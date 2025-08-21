// Email Validation Utilities
// Comprehensive email validation and formatting utilities

export class EmailValidator {
  private static readonly EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  private static readonly DISPOSABLE_DOMAINS = new Set([
    '10minutemail.com',
    'tempmail.org',
    'guerrillamail.com',
    'mailinator.com',
    'temp-mail.org'
  ])

  /**
   * Validates email address format
   */
  static isValidEmail(email: string): boolean {
    if (!email || typeof email !== 'string') {
      return false
    }

    const trimmedEmail = email.trim().toLowerCase()
    
    if (trimmedEmail.length > 254) {
      return false
    }

    return this.EMAIL_REGEX.test(trimmedEmail)
  }

  /**
   * Checks if email domain is from a disposable provider
   */
  static isDisposableEmail(email: string): boolean {
    if (!this.isValidEmail(email)) {
      return false
    }

    const domain = email.split('@')[1].toLowerCase()
    return this.DISPOSABLE_DOMAINS.has(domain)
  }

  /**
   * Normalizes email address
   */
  static normalizeEmail(email: string): string {
    if (!this.isValidEmail(email)) {
      throw new Error('Invalid email address')
    }

    return email.trim().toLowerCase()
  }

  /**
   * Validates batch email list
   */
  static validateEmailBatch(emails: string[]): {
    valid: string[]
    invalid: string[]
    disposable: string[]
  } {
    const result = {
      valid: [] as string[],
      invalid: [] as string[],
      disposable: [] as string[]
    }

    for (const email of emails) {
      if (!this.isValidEmail(email)) {
        result.invalid.push(email)
        continue
      }

      const normalizedEmail = this.normalizeEmail(email)

      if (this.isDisposableEmail(normalizedEmail)) {
        result.disposable.push(normalizedEmail)
        continue
      }

      result.valid.push(normalizedEmail)
    }

    return result
  }

  /**
   * Extracts domain from email address
   */
  static extractDomain(email: string): string | null {
    if (!this.isValidEmail(email)) {
      return null
    }

    return email.split('@')[1].toLowerCase()
  }

  /**
   * Validates email content length limits
   */
  static validateEmailContent(content: {
    subject: string
    htmlContent?: string
    textContent?: string
  }): { isValid: boolean; errors: string[] } {
    const errors: string[] = []

    // Subject validation
    if (!content.subject || content.subject.trim().length === 0) {
      errors.push('Subject is required')
    } else if (content.subject.length > 998) {
      errors.push('Subject is too long (max 998 characters)')
    }

    // Content validation
    if (!content.htmlContent && !content.textContent) {
      errors.push('Either HTML or text content is required')
    }

    if (content.htmlContent && content.htmlContent.length > 102400) {
      errors.push('HTML content is too long (max 100KB)')
    }

    if (content.textContent && content.textContent.length > 51200) {
      errors.push('Text content is too long (max 50KB)')
    }

    return {
      isValid: errors.length === 0,
      errors
    }
  }
}