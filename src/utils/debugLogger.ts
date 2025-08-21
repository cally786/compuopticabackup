// Debug Logger - Envía logs del navegador a Docker WebSocket
class DebugLogger {
  private ws: WebSocket | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectInterval = 2000;

  constructor() {
    this.connect();
  }

  private connect() {
    try {
      // Conectar al debug server en Docker
      this.ws = new WebSocket('ws://localhost:8080');
      
      this.ws.onopen = () => {
        console.log('🔗 Conectado al debug server');
        this.reconnectAttempts = 0;
        this.send('info', '🌐 Navegador conectado al debug server', { 
          userAgent: navigator.userAgent,
          url: window.location.href 
        });
      };

      this.ws.onclose = () => {
        console.log('❌ Desconectado del debug server');
        this.attemptReconnect();
      };

      this.ws.onerror = (error) => {
        console.log('🚨 Error WebSocket:', error);
      };

    } catch (error) {
      console.log('💥 Error conectando debug server:', error);
    }
  }

  private attemptReconnect() {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      console.log(`🔄 Reconectando... intento ${this.reconnectAttempts}`);
      
      setTimeout(() => {
        this.connect();
      }, this.reconnectInterval * this.reconnectAttempts);
    }
  }

  public send(level: 'log' | 'info' | 'warn' | 'error' | 'debug' | 'performance', message: string, data?: any) {
    // Log normal en navegador
    const originalConsole = window.console[level as keyof Console] as Function;
    if (originalConsole) {
      if (data) {
        originalConsole(message, data);
      } else {
        originalConsole(message);
      }
    }

    // Enviar a Docker si está conectado
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      try {
        const payload = {
          level,
          message,
          data,
          timestamp: new Date().toISOString(),
          url: window.location.href
        };
        
        this.ws.send(JSON.stringify(payload));
      } catch (error) {
        console.error('Error enviando log:', error);
      }
    }
  }

  // Métodos de conveniencia
  public log(message: string, data?: any) {
    this.send('log', message, data);
  }

  public info(message: string, data?: any) {
    this.send('info', message, data);
  }

  public warn(message: string, data?: any) {
    this.send('warn', message, data);
  }

  public error(message: string, data?: any) {
    this.send('error', message, data);
  }

  public debug(message: string, data?: any) {
    this.send('debug', message, data);
  }

  public performance(message: string, data?: any) {
    this.send('performance', message, data);
  }
}

// DESACTIVADO: Debug logger que causa errores WebSocket
export const debugLogger = null; // import.meta.env.DEV ? new DebugLogger() : null;

// Helper para reemplazar console.log fácilmente
export function dockerLog(level: 'log' | 'info' | 'warn' | 'error' | 'debug' | 'performance', message: string, data?: any) {
  if (debugLogger) {
    debugLogger.send(level, message, data);
  } else {
    console[level](message, data);
  }
}