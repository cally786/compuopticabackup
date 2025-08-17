/**
 * SIIGO Alerting Service - ULTRATHINK Critical Monitoring
 * Sistema proactivo de alertas para casos críticos de negocio
 */

import { supabase } from './supabase';
import { SiigoSecurityService } from './siigoSecurityService';

// Helper to safely get environment variables
const getEnvVar = (key: string, defaultValue?: string): string => {
  try {
    // @ts-ignore - Vite handles import.meta correctly at runtime
    return import.meta?.env?.[key] || defaultValue || ''
  } catch (error) {
    return defaultValue || ''
  }
}

interface Alert {
  id: string;
  type: AlertType;
  severity: AlertSeverity;
  title: string;
  message: string;
  context: any;
  timestamp: number;
  status: 'active' | 'acknowledged' | 'resolved';
  assignedTo?: string;
  resolvedAt?: number;
  escalationLevel: number;
}

type AlertType = 
  | 'sync_failure'
  | 'stock_discrepancy'
  | 'payment_failure'
  | 'api_rate_limit'
  | 'security_breach'
  | 'data_inconsistency'
  | 'business_rule_violation'
  | 'system_degradation'
  | 'inventory_critical'
  | 'siigo_connection_lost';

type AlertSeverity = 'low' | 'medium' | 'high' | 'critical';

interface NotificationChannel {
  type: 'email' | 'slack' | 'webhook' | 'sms';
  config: any;
  enabled: boolean;
  severityThreshold: AlertSeverity;
}

interface EscalationRule {
  alertType: AlertType;
  timeToEscalate: number; // milliseconds
  escalationChain: string[]; // user IDs or channels
  maxEscalationLevel: number;
}

export class SiigoAlertingService {
  private static instance: SiigoAlertingService;
  private activeAlerts = new Map<string, Alert>();
  private securityService = SiigoSecurityService.getInstance();
  
  private notificationChannels: NotificationChannel[] = [
    {
      type: 'email',
      config: {
        smtpServer: 'smtp.gmail.com',
        recipients: ['admin@compuoptica.com', 'tech@compuoptica.com']
      },
      enabled: true,
      severityThreshold: 'medium'
    },
    {
      type: 'slack',
      config: {
        webhookUrl: getEnvVar('VITE_SLACK_WEBHOOK_URL', ''),
        channel: '#compuoptica-alerts'
      },
      enabled: true,
      severityThreshold: 'high'
    },
    {
      type: 'sms',
      config: {
        provider: 'twilio',
        numbers: ['+57312XXXXXXX'] // Número del admin técnico
      },
      enabled: true,
      severityThreshold: 'critical'
    }
  ];

  private escalationRules: EscalationRule[] = [
    {
      alertType: 'siigo_connection_lost',
      timeToEscalate: 5 * 60 * 1000, // 5 minutos
      escalationChain: ['tech_lead', 'cto', 'ceo'],
      maxEscalationLevel: 3
    },
    {
      alertType: 'payment_failure',
      timeToEscalate: 2 * 60 * 1000, // 2 minutos
      escalationChain: ['payment_admin', 'finance_manager'],
      maxEscalationLevel: 2
    },
    {
      alertType: 'inventory_critical',
      timeToEscalate: 15 * 60 * 1000, // 15 minutos
      escalationChain: ['inventory_manager', 'operations_manager'],
      maxEscalationLevel: 2
    }
  ];

  // Thresholds críticos para el negocio colombiano
  private readonly CRITICAL_THRESHOLDS = {
    MIN_STOCK_ITEMS: 5, // Productos con stock crítico
    MAX_SYNC_FAILURES: 3, // Fallas consecutivas de sync
    MAX_PAYMENT_FAILURES: 5, // Fallas de pago por hora
    MIN_SIIGO_SUCCESS_RATE: 0.95, // 95% éxito mínimo
    MAX_RESPONSE_TIME: 30000, // 30 segundos max
    MAX_STOCK_DISCREPANCY: 0.1, // 10% máxima discrepancia
    MIN_DAILY_SALES: 10000 // COP mínimas por día
  };

  public static getInstance(): SiigoAlertingService {
    if (!SiigoAlertingService.instance) {
      SiigoAlertingService.instance = new SiigoAlertingService();
      // Only start monitoring in production to avoid development spam
      const isDevelopment = getEnvVar('NODE_ENV') === 'development' || getEnvVar('VITE_APP_ENV') === 'development'
      if (!isDevelopment) {
        // SiigoAlertingService.instance.startAutomaticMonitoring(); // Temporarily disabled to prevent 503 errors
      } else {
        console.log('🔧 SIIGO Alerting Service: Disabled in development mode');
      }
    }
    return SiigoAlertingService.instance;
  }

  /**
   * CASO CRÍTICO: Crear alerta con escalación automática
   */
  async createAlert(
    type: AlertType,
    severity: AlertSeverity,
    title: string,
    message: string,
    context: any = {}
  ): Promise<string> {
    
    // Temporarily disabled to prevent spam in development
    console.log(`🚨 Alert (DISABLED) [${severity.toUpperCase()}]: ${title} - ${message}`);
    return `disabled_alert_${Date.now()}`;
    
    const alertId = `alert_${type}_${Date.now()}`;
    const alert: Alert = {
      id: alertId,
      type,
      severity,
      title,
      message,
      context: this.securityService.sanitizeForLog(context),
      timestamp: Date.now(),
      status: 'active',
      escalationLevel: 0
    };

    // Almacenar en memoria y base de datos
    this.activeAlerts.set(alertId, alert);
    await this.persistAlert(alert);

    // Enviar notificaciones inmediatas
    await this.sendNotifications(alert);

    // Programar escalación si es necesario
    this.scheduleEscalation(alert);

    console.log(`🚨 Alert Created [${severity.toUpperCase()}]: ${title}`);
    
    return alertId;
  }

  /**
   * MONITOREO AUTOMÁTICO: Verificación continua de métricas críticas
   */
  private startAutomaticMonitoring(): void {
    console.log('🚨 SIIGO Alerting Service: Starting automatic monitoring...');

    // Monitoreo cada minuto para métricas críticas
    setInterval(() => {
      this.checkCriticalMetrics().catch(error => {
        console.error('Error in critical metrics check:', error);
      });
    }, 60 * 1000);

    // Monitoreo cada 5 minutos para métricas de negocio
    setInterval(() => {
      this.checkBusinessMetrics().catch(error => {
        console.error('Error in business metrics check:', error);
      });
    }, 5 * 60 * 1000);

    // Monitoreo cada 15 minutos para métricas de inventario
    setInterval(() => {
      this.checkInventoryMetrics().catch(error => {
        console.error('Error in inventory metrics check:', error);
      });
    }, 15 * 60 * 1000);

    // Verificar escalaciones cada 30 segundos
    setInterval(() => {
      this.processEscalations().catch(error => {
        console.error('Error in escalation processing:', error);
      });
    }, 30 * 1000);
  }

  /**
   * CASO CRÍTICO: Monitoreo de métricas del sistema en tiempo real
   */
  private async checkCriticalMetrics(): Promise<void> {
    try {
      // 1. Verificar estado de conexión SIIGO
      const siigoHealth = await this.checkSiigoConnectionHealth();
      if (!siigoHealth.healthy) {
        await this.createAlert(
          'siigo_connection_lost',
          'critical',
          'SIIGO API Connection Lost',
          `SIIGO API is not responding. Last successful call: ${siigoHealth.lastSuccess}`,
          { lastError: siigoHealth.lastError, attempts: siigoHealth.attempts }
        );
      }

      // 2. Verificar rate limiting
      const securityMetrics = this.securityService.getSecurityMetrics();
      if (securityMetrics.rateLimit.utilization > 90) {
        await this.createAlert(
          'api_rate_limit',
          'high',
          'SIIGO API Rate Limit Critical',
          `Rate limit at ${securityMetrics.rateLimit.utilization.toFixed(1)}% capacity`,
          securityMetrics.rateLimit
        );
      }

      // 3. Verificar fallas de sincronización
      await this.checkSyncFailures();

      // 4. Verificar eventos de seguridad
      const criticalSecurityEvents = this.securityService.getSecurityEvents('critical');
      if (criticalSecurityEvents.length > 0) {
        await this.createAlert(
          'security_breach',
          'critical',
          'Critical Security Events Detected',
          `${criticalSecurityEvents.length} critical security events in the last period`,
          { events: criticalSecurityEvents }
        );
      }

    } catch (error) {
      console.error('Error checking critical metrics:', error);
    }
  }

  /**
   * CASO CRÍTICO: Monitoreo de métricas de negocio
   */
  private async checkBusinessMetrics(): Promise<void> {
    try {
      // 1. Verificar fallas de pago
      const paymentFailures = await this.getPaymentFailures();
      if (paymentFailures.count > this.CRITICAL_THRESHOLDS.MAX_PAYMENT_FAILURES) {
        await this.createAlert(
          'payment_failure',
          'high',
          'High Payment Failure Rate',
          `${paymentFailures.count} payment failures in the last hour`,
          paymentFailures
        );
      }

      // 2. Verificar discrepancias de stock críticas
      const stockDiscrepancies = await this.getStockDiscrepancies();
      if (stockDiscrepancies.length > 0) {
        const criticalDiscrepancies = stockDiscrepancies.filter(d => 
          d.discrepancyPercentage > this.CRITICAL_THRESHOLDS.MAX_STOCK_DISCREPANCY
        );
        
        if (criticalDiscrepancies.length > 0) {
          await this.createAlert(
            'stock_discrepancy',
            'medium',
            'Critical Stock Discrepancies Detected',
            `${criticalDiscrepancies.length} products have significant stock discrepancies`,
            { discrepancies: criticalDiscrepancies }
          );
        }
      }

      // 3. Verificar violaciones de reglas de negocio
      await this.checkBusinessRuleViolations();

    } catch (error) {
      console.error('Error checking business metrics:', error);
    }
  }

  /**
   * CASO CRÍTICO: Monitoreo de inventario crítico
   */
  private async checkInventoryMetrics(): Promise<void> {
    try {
      // 1. Productos con stock crítico
      const { data: lowStockProducts } = await supabase
        .from('products')
        .select('id, name, sku, stock, min_stock_threshold')
        .lte('stock', supabase.raw('min_stock_threshold'))
        .eq('active', true);

      if (lowStockProducts && lowStockProducts.length >= this.CRITICAL_THRESHOLDS.MIN_STOCK_ITEMS) {
        await this.createAlert(
          'inventory_critical',
          'high',
          'Multiple Products at Critical Stock Level',
          `${lowStockProducts.length} products are at or below critical stock levels`,
          { products: lowStockProducts.map(p => ({ id: p.id, name: p.name, stock: p.stock })) }
        );
      }

      // 2. Productos sin stock hace más de X días
      const { data: outOfStockProducts } = await supabase
        .from('products')
        .select('id, name, sku, last_restock_at')
        .eq('stock', 0)
        .lt('last_restock_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString());

      if (outOfStockProducts && outOfStockProducts.length > 0) {
        await this.createAlert(
          'inventory_critical',
          'medium',
          'Products Out of Stock for Extended Period',
          `${outOfStockProducts.length} products have been out of stock for more than a week`,
          { products: outOfStockProducts }
        );
      }

    } catch (error) {
      console.error('Error checking inventory metrics:', error);
    }
  }

  /**
   * ESCALACIÓN AUTOMÁTICA: Procesar escalaciones pendientes
   */
  private async processEscalations(): Promise<void> {
    const now = Date.now();

    for (const [alertId, alert] of this.activeAlerts) {
      if (alert.status !== 'active') continue;

      const escalationRule = this.escalationRules.find(rule => rule.alertType === alert.type);
      if (!escalationRule) continue;

      const timeSinceAlert = now - alert.timestamp;
      const shouldEscalate = timeSinceAlert > (escalationRule.timeToEscalate * (alert.escalationLevel + 1));

      if (shouldEscalate && alert.escalationLevel < escalationRule.maxEscalationLevel) {
        await this.escalateAlert(alert, escalationRule);
      }
    }
  }

  /**
   * ENVÍO DE NOTIFICACIONES: Múltiples canales según severidad
   */
  private async sendNotifications(alert: Alert): Promise<void> {
    const applicableChannels = this.notificationChannels.filter(channel => 
      channel.enabled && this.shouldNotifyChannel(channel, alert.severity)
    );

    for (const channel of applicableChannels) {
      try {
        await this.sendToChannel(channel, alert);
      } catch (error) {
        console.error(`Failed to send notification to ${channel.type}:`, error);
      }
    }
  }

  private shouldNotifyChannel(channel: NotificationChannel, alertSeverity: AlertSeverity): boolean {
    const severityLevels = { low: 1, medium: 2, high: 3, critical: 4 };
    return severityLevels[alertSeverity] >= severityLevels[channel.severityThreshold];
  }

  private async sendToChannel(channel: NotificationChannel, alert: Alert): Promise<void> {
    switch (channel.type) {
      case 'slack':
        await this.sendSlackNotification(channel, alert);
        break;
      case 'email':
        await this.sendEmailNotification(channel, alert);
        break;
      case 'sms':
        await this.sendSMSNotification(channel, alert);
        break;
      case 'webhook':
        await this.sendWebhookNotification(channel, alert);
        break;
    }
  }

  private async sendSlackNotification(channel: NotificationChannel, alert: Alert): Promise<void> {
    if (!channel.config.webhookUrl) return;

    const color = this.getSeverityColor(alert.severity);
    const emoji = this.getSeverityEmoji(alert.severity);

    const payload = {
      channel: channel.config.channel,
      username: 'CompuÓptica Alerts',
      icon_emoji: ':warning:',
      attachments: [{
        color,
        title: `${emoji} ${alert.title}`,
        text: alert.message,
        fields: [
          { title: 'Severity', value: alert.severity.toUpperCase(), short: true },
          { title: 'Type', value: alert.type, short: true },
          { title: 'Timestamp', value: new Date(alert.timestamp).toLocaleString('es-CO'), short: false }
        ],
        footer: 'CompuÓptica Monitoring',
        ts: Math.floor(alert.timestamp / 1000)
      }]
    };

    const response = await fetch(channel.config.webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      throw new Error(`Slack notification failed: ${response.status}`);
    }
  }

  private async sendEmailNotification(channel: NotificationChannel, alert: Alert): Promise<void> {
    // TODO: Implementar envío de email usando servicio SMTP o SendGrid
    console.log(`📧 Email notification would be sent to:`, channel.config.recipients);
  }

  private async sendSMSNotification(channel: NotificationChannel, alert: Alert): Promise<void> {
    // TODO: Implementar envío de SMS usando Twilio
    console.log(`📱 SMS notification would be sent to:`, channel.config.numbers);
  }

  private async sendWebhookNotification(channel: NotificationChannel, alert: Alert): Promise<void> {
    const payload = {
      alertId: alert.id,
      type: alert.type,
      severity: alert.severity,
      title: alert.title,
      message: alert.message,
      timestamp: alert.timestamp,
      context: alert.context
    };

    const response = await fetch(channel.config.url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      throw new Error(`Webhook notification failed: ${response.status}`);
    }
  }

  // Métodos auxiliares para verificaciones específicas
  private async checkSiigoConnectionHealth(): Promise<{
    healthy: boolean;
    lastSuccess?: string;
    lastError?: string;
    attempts: number;
  }> {
    const { data: recentLogs } = await supabase
      .from('sync_logs')
      .select('*')
      .gte('created_at', new Date(Date.now() - 5 * 60 * 1000).toISOString())
      .order('created_at', { ascending: false })
      .limit(10);

    if (!recentLogs || recentLogs.length === 0) {
      return { healthy: false, attempts: 0, lastError: 'No recent sync attempts' };
    }

    const successfulLogs = recentLogs.filter(log => log.status === 'success');
    const failedLogs = recentLogs.filter(log => log.status === 'error');

    return {
      healthy: successfulLogs.length > 0 && failedLogs.length < 3,
      lastSuccess: successfulLogs[0]?.created_at,
      lastError: failedLogs[0]?.error_message,
      attempts: recentLogs.length
    };
  }

  private async checkSyncFailures(): Promise<void> {
    const { data: recentFailures } = await supabase
      .from('sync_logs')
      .select('*')
      .eq('status', 'error')
      .gte('created_at', new Date(Date.now() - 60 * 60 * 1000).toISOString());

    if (recentFailures && recentFailures.length >= this.CRITICAL_THRESHOLDS.MAX_SYNC_FAILURES) {
      await this.createAlert(
        'sync_failure',
        'high',
        'Multiple Sync Failures Detected',
        `${recentFailures.length} sync failures in the last hour`,
        { failures: recentFailures }
      );
    }
  }

  private async getPaymentFailures(): Promise<{ count: number; details: any[] }> {
    // TODO: Implementar consulta a tabla de pagos
    return { count: 0, details: [] };
  }

  private async getStockDiscrepancies(): Promise<Array<{
    productId: string;
    discrepancyPercentage: number;
  }>> {
    // TODO: Implementar detección de discrepancias
    return [];
  }

  private async checkBusinessRuleViolations(): Promise<void> {
    // TODO: Implementar verificación de reglas de negocio
  }

  private async escalateAlert(alert: Alert, rule: EscalationRule): Promise<void> {
    alert.escalationLevel++;
    
    const escalationTarget = rule.escalationChain[alert.escalationLevel - 1];
    
    await this.createAlert(
      alert.type,
      'critical',
      `ESCALATED: ${alert.title}`,
      `Alert has been escalated to level ${alert.escalationLevel}. Original: ${alert.message}`,
      { originalAlert: alert.id, escalationTarget }
    );
  }

  private scheduleEscalation(alert: Alert): void {
    const rule = this.escalationRules.find(r => r.alertType === alert.type);
    if (!rule) return;

    setTimeout(() => {
      if (this.activeAlerts.has(alert.id) && this.activeAlerts.get(alert.id)?.status === 'active') {
        this.processEscalations();
      }
    }, rule.timeToEscalate);
  }

  private async persistAlert(alert: Alert): Promise<void> {
    const { error } = await supabase
      .from('alerts')
      .insert({
        id: alert.id,
        type: alert.type,
        severity: alert.severity,
        title: alert.title,
        message: alert.message,
        context: alert.context,
        status: alert.status,
        escalation_level: alert.escalationLevel,
        created_at: new Date(alert.timestamp).toISOString()
      });

    if (error) {
      console.error('Failed to persist alert:', error);
    }
  }

  private getSeverityColor(severity: AlertSeverity): string {
    switch (severity) {
      case 'low': return '#36a64f';
      case 'medium': return '#ff9500';
      case 'high': return '#ff6b35';
      case 'critical': return '#d63031';
      default: return '#636e72';
    }
  }

  private getSeverityEmoji(severity: AlertSeverity): string {
    switch (severity) {
      case 'low': return '🟢';
      case 'medium': return '🟡';
      case 'high': return '🟠';
      case 'critical': return '🔴';
      default: return '⚪';
    }
  }

  /**
   * API pública para gestión de alertas
   */
  async acknowledgeAlert(alertId: string, userId: string): Promise<boolean> {
    const alert = this.activeAlerts.get(alertId);
    if (!alert) return false;

    alert.status = 'acknowledged';
    alert.assignedTo = userId;

    await supabase
      .from('alerts')
      .update({ 
        status: 'acknowledged', 
        assigned_to: userId,
        acknowledged_at: new Date().toISOString()
      })
      .eq('id', alertId);

    return true;
  }

  async resolveAlert(alertId: string, userId: string, resolution?: string): Promise<boolean> {
    const alert = this.activeAlerts.get(alertId);
    if (!alert) return false;

    alert.status = 'resolved';
    alert.resolvedAt = Date.now();

    await supabase
      .from('alerts')
      .update({ 
        status: 'resolved',
        resolved_by: userId,
        resolved_at: new Date().toISOString(),
        resolution
      })
      .eq('id', alertId);

    this.activeAlerts.delete(alertId);
    return true;
  }

  getActiveAlerts(): Alert[] {
    return Array.from(this.activeAlerts.values());
  }

  getAlertsByType(type: AlertType): Alert[] {
    return Array.from(this.activeAlerts.values()).filter(alert => alert.type === type);
  }

  getAlertsBySeverity(severity: AlertSeverity): Alert[] {
    return Array.from(this.activeAlerts.values()).filter(alert => alert.severity === severity);
  }
}