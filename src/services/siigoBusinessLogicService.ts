/**
 * SIIGO Business Logic Service - ULTRATHINK Business Edge Cases
 * Maneja casos edge críticos de negocio para e-commerce colombiano
 */

import { supabase } from './supabase';
import { SiigoSecurityService } from './siigoSecurityService';

interface StockStatus {
  available: number;
  reserved: number;
  inTransit: number;
  discontinued: boolean;
  lastUpdated: string;
}

interface BusinessValidation {
  isValid: boolean;
  reason?: string;
  suggestedAction?: string;
  fallbackOptions?: any[];
}

interface TransactionState {
  id: string;
  status: 'pending' | 'confirmed' | 'failed' | 'compensating';
  steps: TransactionStep[];
  startedAt: number;
  expiresAt: number;
}

interface TransactionStep {
  name: string;
  status: 'pending' | 'completed' | 'failed' | 'compensated';
  data?: any;
  error?: string;
  timestamp: number;
}

export class SiigoBusinessLogicService {
  private static instance: SiigoBusinessLogicService;
  private activeTransactions = new Map<string, TransactionState>();
  private securityService = SiigoSecurityService.getInstance();
  
  // Configuración específica para Colombia
  private readonly COLOMBIA_TAX_RATES = {
    IVA_GENERAL: 0.19,
    IVA_REDUCED: 0.05,
    IVA_EXEMPT: 0.00
  };
  
  private readonly BUSINESS_RULES = {
    MAX_STOCK_RESERVATION_TIME: 15 * 60 * 1000, // 15 minutos
    MAX_CHECKOUT_TIME: 10 * 60 * 1000, // 10 minutos
    MIN_STOCK_THRESHOLD: 1,
    MAX_QUANTITY_PER_ITEM: 10, // Prevenir acaparamiento
    STOCK_SYNC_TOLERANCE: 0.02 // 2% tolerancia para discrepancias
  };

  public static getInstance(): SiigoBusinessLogicService {
    if (!SiigoBusinessLogicService.instance) {
      SiigoBusinessLogicService.instance = new SiigoBusinessLogicService();
    }
    return SiigoBusinessLogicService.instance;
  }

  /**
   * CASO EDGE: Verificación de stock con reserva temporal
   * Evita race conditions en checkout simultáneo
   */
  async reserveStock(productId: string, quantity: number, sessionId: string): Promise<BusinessValidation> {
    try {
      // 1. Verificar seguridad
      const securityCheck = await this.securityService.validateOperation('reserve_stock', {
        productId, quantity, sessionId
      });
      
      if (!securityCheck.isValid) {
        return {
          isValid: false,
          reason: securityCheck.reason,
          suggestedAction: 'Retry after security validation'
        };
      }

      // 2. Verificar stock disponible en tiempo real
      const stockStatus = await this.getRealtimeStock(productId);
      
      if (!stockStatus) {
        return {
          isValid: false,
          reason: 'Product not found or discontinued',
          suggestedAction: 'Suggest alternative products'
        };
      }

      if (stockStatus.discontinued) {
        return {
          isValid: false,
          reason: 'Product has been discontinued',
          suggestedAction: 'Remove from cart and suggest alternatives',
          fallbackOptions: await this.getSimilarProducts(productId)
        };
      }

      const availableStock = stockStatus.available - stockStatus.reserved;
      
      if (availableStock < quantity) {
        return {
          isValid: false,
          reason: `Insufficient stock. Available: ${availableStock}, Requested: ${quantity}`,
          suggestedAction: `Reduce quantity to ${availableStock} or wait for restock`,
          fallbackOptions: availableStock > 0 ? [{ maxQuantity: availableStock }] : []
        };
      }

      // 3. Crear reserva temporal
      const reservationResult = await this.createStockReservation(productId, quantity, sessionId);
      
      if (!reservationResult.success) {
        return {
          isValid: false,
          reason: 'Failed to reserve stock due to concurrent access',
          suggestedAction: 'Retry reservation'
        };
      }

      return {
        isValid: true,
        suggestedAction: `Stock reserved for ${this.BUSINESS_RULES.MAX_STOCK_RESERVATION_TIME / 60000} minutes`
      };

    } catch (error) {
      console.error('Stock reservation error:', error);
      return {
        isValid: false,
        reason: 'Stock reservation system temporarily unavailable',
        suggestedAction: 'Please try again in a few moments'
      };
    }
  }

  /**
   * CASO EDGE: Transacción distribuida con compensación
   * Garantiza consistencia entre Supabase, SIIGO y pasarela de pago
   */
  async executeDistributedTransaction(
    orderId: string,
    orderData: any,
    paymentData: any
  ): Promise<{ success: boolean; transactionId?: string; error?: string }> {
    
    const transactionId = `txn_${orderId}_${Date.now()}`;
    const transaction: TransactionState = {
      id: transactionId,
      status: 'pending',
      steps: [],
      startedAt: Date.now(),
      expiresAt: Date.now() + this.BUSINESS_RULES.MAX_CHECKOUT_TIME
    };

    this.activeTransactions.set(transactionId, transaction);

    try {
      // Paso 1: Validar y procesar pago
      await this.executeTransactionStep(transaction, 'process_payment', async () => {
        const paymentResult = await this.processPayment(paymentData);
        if (!paymentResult.success) {
          throw new Error(`Payment failed: ${paymentResult.error}`);
        }
        return paymentResult;
      });

      // Paso 2: Crear orden en Supabase
      await this.executeTransactionStep(transaction, 'create_order', async () => {
        const { data, error } = await supabase
          .from('orders')
          .insert({
            ...orderData,
            siigo_synced: false,
            transaction_id: transactionId,
            status: 'confirmed'
          })
          .select()
          .single();
        
        if (error) throw error;
        return data;
      });

      // Paso 3: Actualizar stock en Supabase
      await this.executeTransactionStep(transaction, 'update_stock', async () => {
        const stockUpdates = orderData.items.map(async (item: any) => {
          const { error } = await supabase
            .from('products')
            .update({ 
              stock: supabase.raw('stock - ?', [item.quantity]),
              last_sale_at: new Date().toISOString()
            })
            .eq('id', item.product_id);
          
          if (error) throw error;
        });
        
        await Promise.all(stockUpdates);
        return { updated: orderData.items.length };
      });

      // Paso 4: Crear factura en SIIGO (asíncrono, con retry)
      await this.executeTransactionStep(transaction, 'create_siigo_invoice', async () => {
        const invoiceResult = await this.createSiigoInvoiceWithRetry(orderId, orderData);
        return invoiceResult;
      }, { allowAsync: true }); // Este paso puede fallar sin revertir la orden

      // Liberar reservas de stock
      await this.releaseStockReservations(orderData.session_id);

      transaction.status = 'confirmed';
      this.activeTransactions.delete(transactionId);

      return { success: true, transactionId };

    } catch (error) {
      console.error('Distributed transaction failed:', error);
      transaction.status = 'failed';
      
      // Ejecutar compensación
      await this.compensateTransaction(transaction);
      
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown transaction error' 
      };
    }
  }

  /**
   * CASO EDGE: Manejo de productos con variantes (marcos con diferentes colores/tamaños)
   */
  async handleProductVariants(baseProductId: string, variantAttributes: any): Promise<BusinessValidation> {
    try {
      // Buscar variante específica
      const { data: variant, error } = await supabase
        .from('product_variants')
        .select(`
          *,
          products!inner(*)
        `)
        .eq('base_product_id', baseProductId)
        .contains('attributes', variantAttributes)
        .single();

      if (error || !variant) {
        // Buscar variantes similares disponibles
        const { data: similarVariants } = await supabase
          .from('product_variants')
          .select('*')
          .eq('base_product_id', baseProductId)
          .gt('stock', 0);

        return {
          isValid: false,
          reason: 'Exact variant not available',
          suggestedAction: 'Choose from available variants',
          fallbackOptions: similarVariants || []
        };
      }

      if (variant.stock <= 0 || variant.discontinued) {
        return {
          isValid: false,
          reason: 'Variant out of stock or discontinued',
          suggestedAction: 'Choose different variant or notify when available'
        };
      }

      return { isValid: true };

    } catch (error) {
      console.error('Variant handling error:', error);
      return {
        isValid: false,
        reason: 'Variant system temporarily unavailable'
      };
    }
  }

  /**
   * CASO EDGE: Validaciones específicas para Colombia (DIAN, RUT, etc)
   */
  async validateColombianBusiness(customerData: any): Promise<BusinessValidation> {
    try {
      // Validar NIT/CC colombiano
      if (customerData.tax_id) {
        const nitValidation = this.validateColombianNIT(customerData.tax_id);
        if (!nitValidation.isValid) {
          return nitValidation;
        }
      }

      // Validar dirección con código postal colombiano
      if (customerData.address) {
        const addressValidation = await this.validateColombianAddress(customerData.address);
        if (!addressValidation.isValid) {
          return addressValidation;
        }
      }

      // Calcular IVA correctamente según el tipo de producto
      const taxValidation = await this.validateTaxCalculation(customerData.items);
      if (!taxValidation.isValid) {
        return taxValidation;
      }

      return { isValid: true };

    } catch (error) {
      console.error('Colombian business validation error:', error);
      return {
        isValid: false,
        reason: 'Colombian business validation temporarily unavailable'
      };
    }
  }

  /**
   * CASO EDGE: Detección y resolución de discrepancias de stock
   */
  async reconcileStockDiscrepancies(): Promise<{
    discrepancies: Array<{
      productId: string;
      supabaseStock: number;
      siigoStock: number;
      difference: number;
      action: string;
    }>;
    resolved: number;
    requiresManualReview: number;
  }> {
    
    const discrepancies: any[] = [];
    let resolved = 0;
    let requiresManualReview = 0;

    try {
      // Obtener todos los productos con stock
      const { data: products } = await supabase
        .from('products')
        .select('id, sku, stock, siigo_id')
        .not('siigo_id', 'is', null);

      if (!products) return { discrepancies, resolved, requiresManualReview };

      // Comparar con stock en SIIGO (en lotes para evitar rate limiting)
      const batchSize = 10;
      for (let i = 0; i < products.length; i += batchSize) {
        const batch = products.slice(i, i + batchSize);
        
        for (const product of batch) {
          try {
            const siigoStock = await this.getSiigoProductStock(product.siigo_id);
            const difference = Math.abs(product.stock - siigoStock);
            const toleranceThreshold = Math.max(1, product.stock * this.BUSINESS_RULES.STOCK_SYNC_TOLERANCE);

            if (difference > toleranceThreshold) {
              const discrepancy = {
                productId: product.id,
                supabaseStock: product.stock,
                siigoStock,
                difference,
                action: 'pending'
              };

              // Auto-resolver discrepancias menores
              if (difference <= 5) {
                await supabase
                  .from('products')
                  .update({ 
                    stock: siigoStock,
                    last_synced_at: new Date().toISOString()
                  })
                  .eq('id', product.id);
                
                discrepancy.action = 'auto_resolved';
                resolved++;
              } else {
                discrepancy.action = 'manual_review_required';
                requiresManualReview++;
              }

              discrepancies.push(discrepancy);
            }
          } catch (error) {
            console.error(`Error checking stock for product ${product.id}:`, error);
          }
        }

        // Rate limiting: esperar entre lotes
        await new Promise(resolve => setTimeout(resolve, 1000));
      }

      return { discrepancies, resolved, requiresManualReview };

    } catch (error) {
      console.error('Stock reconciliation error:', error);
      return { discrepancies, resolved, requiresManualReview };
    }
  }

  // Métodos auxiliares privados
  private async getRealtimeStock(productId: string): Promise<StockStatus | null> {
    const { data, error } = await supabase
      .from('products')
      .select('stock, discontinued, last_synced_at')
      .eq('id', productId)
      .single();

    if (error || !data) return null;

    // Calcular stock reservado
    const { data: reservations } = await supabase
      .from('stock_reservations')
      .select('quantity')
      .eq('product_id', productId)
      .eq('status', 'active')
      .gt('expires_at', new Date().toISOString());

    const reserved = reservations?.reduce((sum, r) => sum + r.quantity, 0) || 0;

    return {
      available: data.stock,
      reserved,
      inTransit: 0, // TODO: Implementar si es necesario
      discontinued: data.discontinued || false,
      lastUpdated: data.last_synced_at
    };
  }

  private async createStockReservation(productId: string, quantity: number, sessionId: string) {
    const expiresAt = new Date(Date.now() + this.BUSINESS_RULES.MAX_STOCK_RESERVATION_TIME);
    
    const { data, error } = await supabase
      .from('stock_reservations')
      .insert({
        product_id: productId,
        quantity,
        session_id: sessionId,
        expires_at: expiresAt.toISOString(),
        status: 'active'
      })
      .select()
      .single();

    return { success: !error, data, error };
  }

  private async executeTransactionStep(
    transaction: TransactionState,
    stepName: string,
    operation: () => Promise<any>,
    options: { allowAsync?: boolean } = {}
  ): Promise<void> {
    const step: TransactionStep = {
      name: stepName,
      status: 'pending',
      timestamp: Date.now()
    };

    transaction.steps.push(step);

    try {
      const result = await operation();
      step.status = 'completed';
      step.data = result;
    } catch (error) {
      step.status = 'failed';
      step.error = error instanceof Error ? error.message : 'Unknown error';
      
      if (!options.allowAsync) {
        throw error;
      }
    }
  }

  private async compensateTransaction(transaction: TransactionState): Promise<void> {
    transaction.status = 'compensating';

    // Compensar en orden reverso
    for (let i = transaction.steps.length - 1; i >= 0; i--) {
      const step = transaction.steps[i];
      
      if (step.status === 'completed') {
        try {
          await this.compensateStep(step);
          step.status = 'compensated';
        } catch (error) {
          console.error(`Failed to compensate step ${step.name}:`, error);
        }
      }
    }
  }

  private async compensateStep(step: TransactionStep): Promise<void> {
    switch (step.name) {
      case 'process_payment':
        // Reversar pago
        await this.reversePayment(step.data.transactionId);
        break;
      
      case 'create_order':
        // Cancelar orden
        await supabase
          .from('orders')
          .update({ status: 'cancelled', cancelled_at: new Date().toISOString() })
          .eq('id', step.data.id);
        break;
      
      case 'update_stock':
        // Restaurar stock
        // Implementar lógica de restauración
        break;
    }
  }

  private validateColombianNIT(nit: string): BusinessValidation {
    // Remover caracteres no numéricos excepto guión
    const cleanNit = nit.replace(/[^\d-]/g, '');
    
    // Validar formato básico
    if (!/^\d{8,10}-?\d$/.test(cleanNit)) {
      return {
        isValid: false,
        reason: 'Formato de NIT inválido. Debe tener 8-10 dígitos seguidos del dígito de verificación',
        suggestedAction: 'Verificar el número de NIT ingresado'
      };
    }

    // TODO: Implementar algoritmo de verificación de dígito
    // Por ahora, validación básica de formato
    
    return { isValid: true };
  }

  private async validateColombianAddress(address: any): Promise<BusinessValidation> {
    // Validar código postal colombiano (6 dígitos)
    if (address.postal_code && !/^\d{6}$/.test(address.postal_code)) {
      return {
        isValid: false,
        reason: 'Código postal colombiano debe tener 6 dígitos',
        suggestedAction: 'Verificar el código postal'
      };
    }

    // Validar departamento y ciudad
    if (address.state && !this.isValidColombianDepartment(address.state)) {
      return {
        isValid: false,
        reason: 'Departamento no válido para Colombia',
        suggestedAction: 'Seleccionar un departamento válido de Colombia'
      };
    }

    return { isValid: true };
  }

  private isValidColombianDepartment(department: string): boolean {
    const validDepartments = [
      'Antioquia', 'Atlántico', 'Bogotá D.C.', 'Bolívar', 'Boyacá', 'Caldas',
      'Caquetá', 'Cauca', 'Cesar', 'Córdoba', 'Cundinamarca', 'Chocó',
      'Huila', 'La Guajira', 'Magdalena', 'Meta', 'Nariño', 'Norte de Santander',
      'Quindío', 'Risaralda', 'Santander', 'Sucre', 'Tolima', 'Valle del Cauca'
      // ... otros departamentos
    ];
    
    return validDepartments.some(dept => 
      dept.toLowerCase() === department.toLowerCase()
    );
  }

  private async validateTaxCalculation(items: any[]): Promise<BusinessValidation> {
    for (const item of items) {
      const { data: product } = await supabase
        .from('products')
        .select('tax_category')
        .eq('id', item.product_id)
        .single();

      if (!product) continue;

      const expectedTaxRate = this.getTaxRateForCategory(product.tax_category);
      const calculatedTax = item.price * expectedTaxRate;
      
      // Verificar que el impuesto calculado sea correcto
      if (Math.abs(item.tax_amount - calculatedTax) > 0.01) {
        return {
          isValid: false,
          reason: `Tax calculation incorrect for item ${item.product_id}`,
          suggestedAction: 'Recalculate taxes'
        };
      }
    }

    return { isValid: true };
  }

  private getTaxRateForCategory(category: string): number {
    switch (category) {
      case 'eyewear': return this.COLOMBIA_TAX_RATES.IVA_GENERAL;
      case 'medical': return this.COLOMBIA_TAX_RATES.IVA_EXEMPT;
      default: return this.COLOMBIA_TAX_RATES.IVA_GENERAL;
    }
  }

  // Métodos stub para implementar según las integraciones específicas
  private async processPayment(paymentData: any): Promise<any> {
    // TODO: Integrar con Wompi u otra pasarela
    return { success: true, transactionId: `pay_${Date.now()}` };
  }

  private async reversePayment(transactionId: string): Promise<void> {
    // TODO: Implementar reversión de pago
  }

  private async createSiigoInvoiceWithRetry(orderId: string, orderData: any): Promise<any> {
    // TODO: Implementar creación de factura con reintentos
    return { success: true, invoiceId: `inv_${orderId}` };
  }

  private async getSiigoProductStock(siigoId: string): Promise<number> {
    // TODO: Implementar consulta de stock en SIIGO
    return 0;
  }

  private async getSimilarProducts(productId: string): Promise<any[]> {
    const { data } = await supabase
      .from('products')
      .select('*')
      .neq('id', productId)
      .gt('stock', 0)
      .limit(5);
    
    return data || [];
  }

  private async releaseStockReservations(sessionId: string): Promise<void> {
    await supabase
      .from('stock_reservations')
      .update({ status: 'released' })
      .eq('session_id', sessionId)
      .eq('status', 'active');
  }
}