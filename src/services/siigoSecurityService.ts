/**
 * SIIGO Security Service - ULTRATHINK Security Layer
 * Maneja casos edge críticos de seguridad y autenticación
 */

interface SecurityValidation {
  isValid: boolean;
  reason?: string;
  action: 'allow' | 'deny' | 'retry' | 'escalate';
}

interface TokenState {
  token: string | null;
  expiresAt: number;
  refreshCount: number;
  lastError: string | null;
}

export class SiigoSecurityService {
  private static instance: SiigoSecurityService;
  
  // Helper to safely get environment variables
  private getEnvVar(key: string, defaultValue: string): string {
    try {
      // @ts-ignore - Vite handles import.meta correctly at runtime
      return import.meta?.env?.[key] || defaultValue
    } catch (error) {
      return defaultValue
    }
  }
  private tokenState: TokenState = {
    token: null,
    expiresAt: 0,
    refreshCount: 0,
    lastError: null
  };
  
  private readonly MAX_REFRESH_ATTEMPTS = 3;
  private readonly SECURITY_BUFFER_MS = 5 * 60 * 1000; // 5 minutos buffer
  private readonly RATE_LIMIT_WINDOW = 60 * 1000; // 1 minuto
  private readonly MAX_REQUESTS_PER_WINDOW = 90; // 90% del límite SIIGO
  
  private requestLog: number[] = [];
  private securityEvents: Array<{
    timestamp: number;
    event: string;
    severity: 'low' | 'medium' | 'high' | 'critical';
    context: any;
  }> = [];

  public static getInstance(): SiigoSecurityService {
    if (!SiigoSecurityService.instance) {
      SiigoSecurityService.instance = new SiigoSecurityService();
    }
    return SiigoSecurityService.instance;
  }

  /**
   * CASO EDGE: Validación antes de cualquier operación SIIGO
   */
  async validateOperation(operation: string, context: any): Promise<SecurityValidation> {
    try {
      // 1. Verificar rate limiting inteligente
      if (!this.isWithinRateLimit()) {
        this.logSecurityEvent('rate_limit_exceeded', 'high', { operation, context });
        return {
          isValid: false,
          reason: 'Rate limit exceeded. SIIGO API allows max 100 req/min',
          action: 'retry'
        };
      }

      // 2. Verificar estado del token
      const tokenValidation = await this.validateToken();
      if (!tokenValidation.isValid) {
        return tokenValidation;
      }

      // 3. Validar entrada para prevenir inyección
      const inputValidation = this.validateInput(context);
      if (!inputValidation.isValid) {
        this.logSecurityEvent('input_validation_failed', 'high', { operation, context });
        return inputValidation;
      }

      // 4. Verificar si SIIGO está disponible (circuit breaker pattern)
      const healthValidation = await this.checkSiigoHealth();
      if (!healthValidation.isValid) {
        return healthValidation;
      }

      // Registrar operación exitosa
      this.requestLog.push(Date.now());
      return { isValid: true, action: 'allow' };

    } catch (error) {
      this.logSecurityEvent('validation_error', 'critical', { operation, error });
      return {
        isValid: false,
        reason: 'Security validation failed',
        action: 'deny'
      };
    }
  }

  /**
   * CASO EDGE: Token expiration durante operación crítica
   */
  private async validateToken(): Promise<SecurityValidation> {
    const now = Date.now();
    
    // Si el token expira en menos de 5 minutos, renovar preventivamente
    if (this.tokenState.expiresAt - now < this.SECURITY_BUFFER_MS) {
      try {
        await this.refreshToken();
      } catch (error) {
        this.logSecurityEvent('token_refresh_failed', 'critical', { error });
        
        if (this.tokenState.refreshCount >= this.MAX_REFRESH_ATTEMPTS) {
          return {
            isValid: false,
            reason: 'Token refresh failed after maximum attempts',
            action: 'escalate'
          };
        }
        
        return {
          isValid: false,
          reason: 'Token refresh failed, will retry',
          action: 'retry'
        };
      }
    }

    return { isValid: true, action: 'allow' };
  }

  /**
   * CASO EDGE: Rate limiting inteligente considerando operaciones críticas
   */
  private isWithinRateLimit(): boolean {
    const now = Date.now();
    
    // Limpiar requests antiguos
    this.requestLog = this.requestLog.filter(timestamp => 
      now - timestamp < this.RATE_LIMIT_WINDOW
    );
    
    return this.requestLog.length < this.MAX_REQUESTS_PER_WINDOW;
  }

  /**
   * CASO EDGE: Validación de entrada para prevenir inyección SQL/NoSQL
   */
  private validateInput(input: any): SecurityValidation {
    if (!input) {
      return { isValid: true, action: 'allow' };
    }

    const dangerousPatterns = [
      /[<>]/g, // XSS
      /[;'"\\]/g, // SQL injection
      /\${.*}/g, // Template injection
      /__proto__|constructor|prototype/gi, // Prototype pollution
      /javascript:|data:|vbscript:/gi // Protocol injection
    ];

    const inputString = JSON.stringify(input);
    
    for (const pattern of dangerousPatterns) {
      if (pattern.test(inputString)) {
        return {
          isValid: false,
          reason: 'Input contains potentially dangerous characters',
          action: 'deny'
        };
      }
    }

    // Validar longitud para prevenir DoS
    if (inputString.length > 10000) {
      return {
        isValid: false,
        reason: 'Input payload too large',
        action: 'deny'
      };
    }

    return { isValid: true, action: 'allow' };
  }

  /**
   * CASO EDGE: Circuit breaker para SIIGO API
   */
  private circuitBreakerState: 'closed' | 'open' | 'half-open' = 'closed';
  private circuitBreakerFailures = 0;
  private circuitBreakerLastFailure = 0;
  private readonly CIRCUIT_BREAKER_THRESHOLD = 5;
  private readonly CIRCUIT_BREAKER_RESET_TIME = 60000; // 1 minuto

  private async checkSiigoHealth(): Promise<SecurityValidation> {
    const now = Date.now();

    // Si el circuit breaker está abierto
    if (this.circuitBreakerState === 'open') {
      // Verificar si es tiempo de intentar de nuevo (half-open)
      if (now - this.circuitBreakerLastFailure > this.CIRCUIT_BREAKER_RESET_TIME) {
        this.circuitBreakerState = 'half-open';
      } else {
        return {
          isValid: false,
          reason: 'SIIGO API circuit breaker is open - service temporarily unavailable',
          action: 'retry'
        };
      }
    }

    return { isValid: true, action: 'allow' };
  }

  /**
   * CASO EDGE: Registrar falla para circuit breaker
   */
  recordSiigoFailure(error: any): void {
    this.circuitBreakerFailures++;
    this.circuitBreakerLastFailure = Date.now();

    this.logSecurityEvent('siigo_api_failure', 'high', { error, failures: this.circuitBreakerFailures });

    if (this.circuitBreakerFailures >= this.CIRCUIT_BREAKER_THRESHOLD) {
      this.circuitBreakerState = 'open';
      this.logSecurityEvent('circuit_breaker_opened', 'critical', {
        failures: this.circuitBreakerFailures
      });
    }
  }

  /**
   * CASO EDGE: Registrar éxito para circuit breaker
   */
  recordSiigoSuccess(): void {
    if (this.circuitBreakerState === 'half-open') {
      this.circuitBreakerState = 'closed';
      this.circuitBreakerFailures = 0;
      this.logSecurityEvent('circuit_breaker_closed', 'medium', {});
    }
  }

  /**
   * Refresh token con manejo de errores
   */
  private async refreshToken(): Promise<void> {
    this.tokenState.refreshCount++;
    
    try {
      // Simular llamada a SIIGO para obtener nuevo token
      const response = await fetch(`${this.getEnvVar('VITE_SIIGO_API_URL', 'https://api.siigo.com')}/auth`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          username: this.getEnvVar('VITE_SIIGO_USERNAME', ''),
          access_key: this.getEnvVar('VITE_SIIGO_ACCESS_KEY', '')
        })
      });

      if (!response.ok) {
        throw new Error(`Token refresh failed: ${response.status}`);
      }

      const data = await response.json();
      this.tokenState.token = data.access_token;
      this.tokenState.expiresAt = Date.now() + (data.expires_in * 1000);
      this.tokenState.refreshCount = 0;
      this.tokenState.lastError = null;

      this.logSecurityEvent('token_refreshed', 'low', {
        expiresAt: this.tokenState.expiresAt
      });

    } catch (error) {
      this.tokenState.lastError = error instanceof Error ? error.message : 'Unknown error';
      throw error;
    }
  }

  /**
   * Log de eventos de seguridad
   */
  private logSecurityEvent(
    event: string,
    severity: 'low' | 'medium' | 'high' | 'critical',
    context: any
  ): void {
    this.securityEvents.push({
      timestamp: Date.now(),
      event,
      severity,
      context
    });

    // Mantener solo los últimos 100 eventos
    if (this.securityEvents.length > 100) {
      this.securityEvents = this.securityEvents.slice(-100);
    }

    // Log críticos van a consola inmediatamente
    if (severity === 'critical') {
      console.error(`🚨 SIIGO Security Critical Event: ${event}`, context);
    }
  }

  /**
   * Obtener eventos de seguridad para monitoreo
   */
  getSecurityEvents(severity?: 'low' | 'medium' | 'high' | 'critical'): Array<any> {
    if (!severity) return this.securityEvents;
    return this.securityEvents.filter(event => event.severity === severity);
  }

  /**
   * CASO EDGE: Sanitizar datos para logs (no exponer credenciales)
   */
  sanitizeForLog(data: any): any {
    if (!data || typeof data !== 'object') return data;

    const sensitiveKeys = [
      'password', 'token', 'access_key', 'secret', 'key',
      'authorization', 'auth', 'credential', 'pass'
    ];

    const sanitized = { ...data };
    
    for (const key in sanitized) {
      if (sensitiveKeys.some(sensitive => 
        key.toLowerCase().includes(sensitive.toLowerCase())
      )) {
        sanitized[key] = '***REDACTED***';
      } else if (typeof sanitized[key] === 'object') {
        sanitized[key] = this.sanitizeForLog(sanitized[key]);
      }
    }

    return sanitized;
  }

  /**
   * Reset del circuit breaker (para testing o recovery manual)
   */
  resetCircuitBreaker(): void {
    this.circuitBreakerState = 'closed';
    this.circuitBreakerFailures = 0;
    this.circuitBreakerLastFailure = 0;
    this.logSecurityEvent('circuit_breaker_manually_reset', 'medium', {});
  }

  /**
   * Obtener métricas de seguridad
   */
  getSecurityMetrics() {
    const now = Date.now();
    const recentRequests = this.requestLog.filter(timestamp => 
      now - timestamp < this.RATE_LIMIT_WINDOW
    );

    return {
      rateLimit: {
        current: recentRequests.length,
        limit: this.MAX_REQUESTS_PER_WINDOW,
        utilization: (recentRequests.length / this.MAX_REQUESTS_PER_WINDOW) * 100
      },
      circuitBreaker: {
        state: this.circuitBreakerState,
        failures: this.circuitBreakerFailures,
        lastFailure: this.circuitBreakerLastFailure
      },
      token: {
        isValid: this.tokenState.expiresAt > now,
        expiresIn: Math.max(0, this.tokenState.expiresAt - now),
        refreshCount: this.tokenState.refreshCount
      },
      events: {
        total: this.securityEvents.length,
        critical: this.securityEvents.filter(e => e.severity === 'critical').length,
        high: this.securityEvents.filter(e => e.severity === 'high').length
      }
    };
  }
}