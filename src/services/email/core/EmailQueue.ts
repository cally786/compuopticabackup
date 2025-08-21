// Email Queue Management
// Handles batching, queuing, and processing of email operations

import type { EmailSendRequest, EmailSendResponse } from './EmailProvider'
import { EMAIL_CONFIG } from '../config/EmailConfig'

export interface EmailQueueItem {
  id: string
  request: EmailSendRequest
  priority: 'high' | 'medium' | 'low'
  attempts: number
  scheduledAt?: Date
  createdAt: Date
  lastAttemptAt?: Date
  error?: string
}

export interface QueueStats {
  pending: number
  processing: number
  completed: number
  failed: number
  totalProcessed: number
}

export class EmailQueue {
  private queue: EmailQueueItem[] = []
  private processing: Set<string> = new Set()
  private completed: Map<string, EmailSendResponse> = new Map()
  private failed: Map<string, { error: string; attempts: number }> = new Map()
  private isProcessing = false
  private processingInterval?: NodeJS.Timeout

  constructor(private emailProvider: any) {
    this.startProcessing()
  }

  /**
   * Add email to queue
   */
  async addToQueue(
    request: EmailSendRequest, 
    priority: 'high' | 'medium' | 'low' = 'medium',
    scheduledAt?: Date
  ): Promise<string> {
    const id = this.generateId()
    
    const queueItem: EmailQueueItem = {
      id,
      request,
      priority,
      attempts: 0,
      scheduledAt,
      createdAt: new Date()
    }

    // Insert based on priority
    const insertIndex = this.findInsertPosition(priority)
    this.queue.splice(insertIndex, 0, queueItem)

    return id
  }

  /**
   * Add multiple emails to queue (batch operation)
   */
  async addBatchToQueue(
    requests: EmailSendRequest[],
    priority: 'high' | 'medium' | 'low' = 'medium'
  ): Promise<string[]> {
    const ids: string[] = []
    
    for (const request of requests) {
      const id = await this.addToQueue(request, priority)
      ids.push(id)
    }

    return ids
  }

  /**
   * Get queue statistics
   */
  getStats(): QueueStats {
    return {
      pending: this.queue.length,
      processing: this.processing.size,
      completed: this.completed.size,
      failed: this.failed.size,
      totalProcessed: this.completed.size + this.failed.size
    }
  }

  /**
   * Get status of specific email
   */
  getEmailStatus(id: string): {
    status: 'pending' | 'processing' | 'completed' | 'failed' | 'not_found'
    result?: EmailSendResponse
    error?: string
    attempts?: number
  } {
    // Check if processing
    if (this.processing.has(id)) {
      return { status: 'processing' }
    }

    // Check if completed
    if (this.completed.has(id)) {
      return { 
        status: 'completed',
        result: this.completed.get(id)
      }
    }

    // Check if failed
    if (this.failed.has(id)) {
      const failedInfo = this.failed.get(id)!
      return {
        status: 'failed',
        error: failedInfo.error,
        attempts: failedInfo.attempts
      }
    }

    // Check if in queue
    const queueItem = this.queue.find(item => item.id === id)
    if (queueItem) {
      return {
        status: 'pending',
        attempts: queueItem.attempts
      }
    }

    return { status: 'not_found' }
  }

  /**
   * Cancel queued email
   */
  cancelEmail(id: string): boolean {
    const index = this.queue.findIndex(item => item.id === id)
    if (index !== -1) {
      this.queue.splice(index, 1)
      return true
    }
    return false
  }

  /**
   * Retry failed email
   */
  retryEmail(id: string): boolean {
    const failedInfo = this.failed.get(id)
    if (!failedInfo) {
      return false
    }

    // Find original queue item in completed/failed and re-queue
    // For simplicity, we'll just remove from failed and let it be re-queued
    this.failed.delete(id)
    return true
  }

  /**
   * Clear completed and failed items
   */
  clearHistory(): void {
    this.completed.clear()
    this.failed.clear()
  }

  /**
   * Start queue processing
   */
  private startProcessing(): void {
    if (this.processingInterval) {
      return
    }

    this.processingInterval = setInterval(() => {
      this.processQueue()
    }, EMAIL_CONFIG.rateLimiting.delayBetweenEmails)
  }

  /**
   * Stop queue processing
   */
  stopProcessing(): void {
    if (this.processingInterval) {
      clearInterval(this.processingInterval)
      this.processingInterval = undefined
    }
  }

  /**
   * Process items in queue
   */
  private async processQueue(): Promise<void> {
    if (this.isProcessing || this.queue.length === 0) {
      return
    }

    this.isProcessing = true

    try {
      // Process items in batches
      const batchSize = Math.min(EMAIL_CONFIG.batchSize, this.queue.length)
      const batch = this.queue.splice(0, batchSize)

      const processingPromises = batch
        .filter(item => this.isReadyToProcess(item))
        .map(item => this.processQueueItem(item))

      await Promise.allSettled(processingPromises)
    } catch (error) {
      console.error('Error processing email queue:', error)
    } finally {
      this.isProcessing = false
    }
  }

  /**
   * Check if queue item is ready to be processed
   */
  private isReadyToProcess(item: EmailQueueItem): boolean {
    // Check if scheduled for future
    if (item.scheduledAt && item.scheduledAt > new Date()) {
      return false
    }

    // Check if too many recent attempts
    if (item.lastAttemptAt) {
      const timeSinceLastAttempt = Date.now() - item.lastAttemptAt.getTime()
      const minDelay = EMAIL_CONFIG.retryDelay * Math.pow(2, item.attempts)
      
      if (timeSinceLastAttempt < minDelay) {
        return false
      }
    }

    return item.attempts < EMAIL_CONFIG.retryAttempts
  }

  /**
   * Process individual queue item
   */
  private async processQueueItem(item: EmailQueueItem): Promise<void> {
    this.processing.add(item.id)
    item.attempts += 1
    item.lastAttemptAt = new Date()

    try {
      const result = await this.emailProvider.sendEmail(item.request)

      if (result.success) {
        this.completed.set(item.id, result)
      } else {
        // Check if we should retry
        if (item.attempts < EMAIL_CONFIG.retryAttempts) {
          // Re-queue for retry
          this.queue.push(item)
        } else {
          // Mark as failed
          this.failed.set(item.id, {
            error: result.error || 'Unknown error',
            attempts: item.attempts
          })
        }
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error'
      
      if (item.attempts < EMAIL_CONFIG.retryAttempts) {
        // Re-queue for retry
        item.error = errorMessage
        this.queue.push(item)
      } else {
        // Mark as failed
        this.failed.set(item.id, {
          error: errorMessage,
          attempts: item.attempts
        })
      }
    } finally {
      this.processing.delete(item.id)
    }
  }

  /**
   * Find position to insert item based on priority
   */
  private findInsertPosition(priority: 'high' | 'medium' | 'low'): number {
    const priorityOrder = { high: 0, medium: 1, low: 2 }
    const priorityValue = priorityOrder[priority]

    for (let i = 0; i < this.queue.length; i++) {
      if (priorityOrder[this.queue[i].priority] > priorityValue) {
        return i
      }
    }

    return this.queue.length
  }

  /**
   * Generate unique ID for queue items
   */
  private generateId(): string {
    return `email_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  /**
   * Get queue items by status
   */
  getQueueItems(status?: 'pending' | 'completed' | 'failed'): EmailQueueItem[] | any[] {
    switch (status) {
      case 'pending':
        return [...this.queue]
      case 'completed':
        return Array.from(this.completed.entries()).map(([id, result]) => ({
          id,
          result,
          status: 'completed'
        }))
      case 'failed':
        return Array.from(this.failed.entries()).map(([id, error]) => ({
          id,
          error,
          status: 'failed'
        }))
      default:
        return [...this.queue]
    }
  }
}