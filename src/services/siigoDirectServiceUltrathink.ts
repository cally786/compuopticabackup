/**
 * SIIGO Direct Service - ULTRATHINK Enhanced Version
 * Integra las funcionalidades avanzadas de seguridad, alertas y casos edge
 */

import { SiigoSecurityService } from './siigoSecurityService';
import { SiigoBusinessLogicService } from './siigoBusinessLogicService';
import { SiigoAlertingService } from './siigoAlertingService';
import { supabase } from './supabase';

interface CreateProductData {
  code: string;
  name: string;
  price: number;
  cost?: number;
  category?: string;
  brand?: string;
  description?: string;
  specifications?: any;
  variants?: ProductVariant[];
}

interface ProductVariant {
  attributes: { [key: string]: string }; // { color: "negro", size: "M" }
  sku: string;
  priceAdjustment: number;
  stock: number;
}

interface StockVerificationResult {
  available: boolean;
  currentStock: number;
  reservedStock: number;
  availableStock: number;
  message: string;
  suggestedActions?: string[];
  reservationId?: string;
}

interface InvoiceCreationResult {
  success: boolean;
  invoiceId?: string;
  siigoId?: string;
  error?: string;
  transactionData?: any;
}

export class SiigoDirectServiceUltrathink {
  private static instance: SiigoDirectServiceUltrathink;
  private securityService = SiigoSecurityService.getInstance();
  private businessLogicService = SiigoBusinessLogicService.getInstance();
  private alertingService = SiigoAlertingService.getInstance();
  
  private readonly API_BASE_URL = this.getEnvVar('VITE_SIIGO_API_URL') || (() => {
    throw new Error('VITE_SIIGO_API_URL environment variable is required')
  })();

  // Helper to safely get environment variables - Security: No fallbacks for production
  private getEnvVar(key: string, defaultValue?: string): string {
    try {
      // @ts-ignore - Vite handles import.meta correctly at runtime
      return import.meta?.env?.[key] || defaultValue
    } catch (error) {
      return defaultValue
    }
  }
  
  public static getInstance(): SiigoDirectServiceUltrathink {
    if (!SiigoDirectServiceUltrathink.instance) {
      SiigoDirectServiceUltrathink.instance = new SiigoDirectServiceUltrathink();
    }
    return SiigoDirectServiceUltrathink.instance;
  }

  /**
   * ULTRATHINK: Verificación de stock con reserva automática y casos edge
   */
  async verifyStockWithReservation(
    productId: string,
    quantity: number,
    sessionId: string,
    userId?: string
  ): Promise<StockVerificationResult> {
    
    try {
      // 1. Validación de seguridad previa
      const securityValidation = await this.securityService.validateOperation('verify_stock', {
        productId, quantity, sessionId
      });

      if (!securityValidation.isValid) {
        await this.alertingService.createAlert(
          'security_breach',
          'high',
          'Stock Verification Security Violation',
          `Security validation failed: ${securityValidation.reason}`,
          { productId, sessionId, reason: securityValidation.reason }
        );

        return {
          available: false,
          currentStock: 0,
          reservedStock: 0,
          availableStock: 0,
          message: 'Security validation failed',
          suggestedActions: ['Please try again or contact support']
        };
      }

      // 2. Verificar stock usando función de base de datos (optimizada)
      const { data: stockData, error: stockError } = await supabase
        .rpc('get_available_stock', { product_uuid: productId });

      if (stockError) {
        await this.alertingService.createAlert(
          'data_inconsistency',
          'medium',
          'Stock Verification Database Error',
          `Failed to retrieve stock data: ${stockError.message}`,
          { productId, error: stockError }
        );

        throw new Error(`Stock verification failed: ${stockError.message}`);
      }

      const availableStock = stockData || 0;

      // 3. Casos edge específicos
      if (quantity <= 0) {
        return {
          available: false,
          currentStock: availableStock,
          reservedStock: 0,
          availableStock,
          message: 'Invalid quantity requested',
          suggestedActions: ['Please specify a valid quantity (> 0)']
        };
      }

      if (quantity > 10) { // Prevenir acaparamiento
        await this.alertingService.createAlert(
          'business_rule_violation',
          'medium',
          'High Quantity Request Detected',
          `User requested ${quantity} units of product ${productId}`,
          { productId, quantity, sessionId, userId }
        );

        return {
          available: false,
          currentStock: availableStock,
          reservedStock: 0,
          availableStock,
          message: 'Quantity exceeds maximum allowed per purchase',
          suggestedActions: ['Maximum 10 units per product', 'Contact sales for bulk orders']
        };
      }

      // 4. Verificar disponibilidad y crear reserva
      if (availableStock >= quantity) {
        // Intentar crear reserva
        const reservationResult = await this.businessLogicService.reserveStock(
          productId, quantity, sessionId
        );

        if (reservationResult.isValid) {
          // Reserva exitosa
          return {
            available: true,
            currentStock: availableStock + quantity, // Stock total aproximado
            reservedStock: quantity,
            availableStock: availableStock - quantity,
            message: `${quantity} units reserved successfully`,
            reservationId: `reservation_${sessionId}_${productId}`
          };
        } else {
          // Reserva falló (race condition)
          return {
            available: false,
            currentStock: availableStock,
            reservedStock: 0,
            availableStock,
            message: reservationResult.reason || 'Unable to reserve stock',
            suggestedActions: reservationResult.fallbackOptions?.map(o => o.suggestion) || ['Try again']
          };
        }
      } else {
        // Stock insuficiente
        const suggestedActions = [
          availableStock > 0 ? `Reduce quantity to ${availableStock}` : 'Product out of stock',
          'Add to wishlist for restock notifications'
        ];

        // Verificar si hay productos similares disponibles
        const { data: similarProducts } = await supabase
          .from('products')
          .select('id, name, stock_quantity')
          .eq('category_id', (await supabase.from('products').select('category_id').eq('id', productId).single()).data?.category_id)
          .gt('stock_quantity', 0)
          .neq('id', productId)
          .limit(3);

        if (similarProducts && similarProducts.length > 0) {
          suggestedActions.push('View similar available products');
        }

        return {
          available: false,
          currentStock: availableStock,
          reservedStock: 0,
          availableStock,
          message: `Insufficient stock. Available: ${availableStock}, Requested: ${quantity}`,
          suggestedActions
        };
      }

    } catch (error) {
      // Error crítico - crear alerta
      await this.alertingService.createAlert(
        'system_degradation',
        'high',
        'Stock Verification System Error',
        `Critical error in stock verification: ${error instanceof Error ? error.message : 'Unknown error'}`,
        { productId, quantity, sessionId, error }
      );

      console.error('Stock verification error:', error);
      
      return {
        available: false,
        currentStock: 0,
        reservedStock: 0,
        availableStock: 0,
        message: 'Stock verification temporarily unavailable',
        suggestedActions: ['Please try again in a few moments', 'Contact support if issue persists']
      };
    }
  }

  /**
   * ULTRATHINK: Creación de producto con variantes y validaciones colombianas
   */
  async createProductWithVariants(productData: CreateProductData): Promise<{
    success: boolean;
    productId?: string;
    siigoId?: string;
    variants?: any[];
    error?: string;
  }> {
    
    try {
      // 1. Validación de seguridad
      const securityValidation = await this.securityService.validateOperation('create_product', productData);
      if (!securityValidation.isValid) {
        throw new Error(`Security validation failed: ${securityValidation.reason}`);
      }

      // 2. Validaciones específicas colombianas
      const businessValidation = await this.businessLogicService.validateColombianBusiness({
        product: productData
      });
      
      if (!businessValidation.isValid) {
        throw new Error(`Business validation failed: ${businessValidation.reason}`);
      }

      // 3. Crear producto base en SIIGO
      const siigoProductData = this.mapToSiigoFormat(productData);
      const siigoResponse = await this.createProductInSiigo(siigoProductData);
      
      if (!siigoResponse.success) {
        throw new Error(`SIIGO creation failed: ${siigoResponse.error}`);
      }

      // 4. Crear producto en Supabase
      const { data: product, error: productError } = await supabase
        .from('products')
        .insert({
          sku: productData.code,
          name: productData.name,
          slug: this.generateSlug(productData.name),
          description: productData.description,
          price_cents: Math.round(productData.price * 100),
          cost_cents: productData.cost ? Math.round(productData.cost * 100) : null,
          specifications: productData.specifications || {},
          stock_quantity: 0, // Se actualiza después
          siigo_id: siigoResponse.siigoId,
          siigo_synced: true,
          last_synced_at: new Date().toISOString(),
          tax_category: this.determineTaxCategory(productData),
          // Campos requeridos - obtener de datos existentes o defaults
          category_id: await this.getDefaultCategoryId(),
          brand_id: await this.getDefaultBrandId()
        })
        .select()
        .single();

      if (productError) {
        // Compensar: eliminar de SIIGO si falló la creación en Supabase
        await this.compensateProductCreation(siigoResponse.siigoId);
        throw new Error(`Database creation failed: ${productError.message}`);
      }

      // 5. Crear variantes si existen
      const createdVariants = [];
      if (productData.variants && productData.variants.length > 0) {
        for (const variant of productData.variants) {
          try {
            const variantResult = await this.createProductVariant(product.id, variant);
            if (variantResult.success) {
              createdVariants.push(variantResult);
            }
          } catch (variantError) {
            console.error(`Failed to create variant ${variant.sku}:`, variantError);
            // No fallar todo el proceso por una variante
          }
        }
      }

      // 6. Registrar éxito para circuit breaker
      this.securityService.recordSiigoSuccess();

      return {
        success: true,
        productId: product.id,
        siigoId: siigoResponse.siigoId,
        variants: createdVariants
      };

    } catch (error) {
      // 7. Manejo de errores con alertas
      this.securityService.recordSiigoFailure(error);
      
      await this.alertingService.createAlert(
        'sync_failure',
        'high',
        'Product Creation Failed',
        `Failed to create product: ${error instanceof Error ? error.message : 'Unknown error'}`,
        { productData: this.securityService.sanitizeForLog(productData), error }
      );

      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * ULTRATHINK: Creación de factura con transacción distribuida
   */
  async createInvoiceWithTransaction(
    orderId: string,
    paymentTransactionId: string
  ): Promise<InvoiceCreationResult> {
    
    try {
      // 1. Obtener datos de la orden
      const { data: order, error: orderError } = await supabase
        .from('orders')
        .select(`
          *,
          order_items (
            *,
            products (*)
          )
        `)
        .eq('id', orderId)
        .single();

      if (orderError || !order) {
        throw new Error(`Order not found: ${orderError?.message || 'Invalid order ID'}`);
      }

      // 2. Ejecutar transacción distribuida
      const transactionResult = await this.businessLogicService.executeDistributedTransaction(
        orderId,
        order,
        { transactionId: paymentTransactionId }
      );

      if (!transactionResult.success) {
        throw new Error(`Transaction failed: ${transactionResult.error}`);
      }

      // 3. Crear factura en SIIGO (parte de la transacción)
      const invoiceData = this.mapOrderToSiigoInvoice(order);
      const siigoInvoiceResponse = await this.createInvoiceInSiigo(invoiceData);

      if (!siigoInvoiceResponse.success) {
        // La transacción ya manejó la compensación
        throw new Error(`SIIGO invoice creation failed: ${siigoInvoiceResponse.error}`);
      }

      // 4. Actualizar orden con datos de factura
      await supabase
        .from('orders')
        .update({
          siigo_invoice_id: siigoInvoiceResponse.invoiceId,
          siigo_synced: true,
          last_synced_at: new Date().toISOString()
        })
        .eq('id', orderId);

      return {
        success: true,
        invoiceId: siigoInvoiceResponse.invoiceId,
        siigoId: siigoInvoiceResponse.invoiceId,
        transactionData: {
          transactionId: transactionResult.transactionId,
          orderId,
          paymentTransactionId
        }
      };

    } catch (error) {
      await this.alertingService.createAlert(
        'payment_failure',
        'critical',
        'Invoice Creation Failed',
        `Critical failure creating invoice for order ${orderId}: ${error instanceof Error ? error.message : 'Unknown error'}`,
        { orderId, paymentTransactionId, error }
      );

      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * ULTRATHINK: Health check con métricas detalladas
   */
  async healthCheckUltrathink(): Promise<{
    healthy: boolean;
    metrics: any;
    alerts: any[];
    recommendations: string[];
  }> {
    
    const startTime = Date.now();
    const healthData = {
      healthy: true,
      metrics: {},
      alerts: [],
      recommendations: []
    };

    try {
      // 1. Métricas de seguridad
      healthData.metrics.security = this.securityService.getSecurityMetrics();
      
      // 2. Alertas activas
      healthData.alerts = this.alertingService.getActiveAlerts();
      
      // 3. Métricas de negocio
      const { data: businessMetrics } = await supabase.rpc('get_business_metrics');
      healthData.metrics.business = businessMetrics;
      
      // 4. Productos con stock crítico
      const { data: criticalStock } = await supabase.rpc('get_critical_stock_products');
      healthData.metrics.criticalStock = criticalStock;
      
      // 5. Evaluación de salud general
      const criticalAlerts = healthData.alerts.filter(a => a.severity === 'critical');
      const highAlerts = healthData.alerts.filter(a => a.severity === 'high');
      
      if (criticalAlerts.length > 0) {
        healthData.healthy = false;
        healthData.recommendations.push(`Address ${criticalAlerts.length} critical alerts immediately`);
      }
      
      if (healthData.metrics.security.rateLimit.utilization > 80) {
        healthData.recommendations.push('Rate limit usage is high - consider optimizing API calls');
      }
      
      if (healthData.metrics.security.circuitBreaker.state !== 'closed') {
        healthData.healthy = false;
        healthData.recommendations.push('SIIGO circuit breaker is open - service degraded');
      }
      
      if (criticalStock && criticalStock.length > 5) {
        healthData.recommendations.push(`${criticalStock.length} products have critical stock levels`);
      }
      
      // 6. Métricas de rendimiento
      const responseTime = Date.now() - startTime;
      healthData.metrics.performance = {
        responseTime,
        healthy: responseTime < 5000 // 5 segundos máximo
      };
      
      if (responseTime > 10000) {
        healthData.healthy = false;
        healthData.recommendations.push('Health check response time is too slow');
      }

    } catch (error) {
      healthData.healthy = false;
      healthData.recommendations.push('Health check system experiencing errors');
      
      await this.alertingService.createAlert(
        'system_degradation',
        'high',
        'Health Check Failed',
        `Health check system error: ${error instanceof Error ? error.message : 'Unknown error'}`,
        { error }
      );
    }

    return healthData;
  }

  // Métodos auxiliares privados
  private mapToSiigoFormat(productData: CreateProductData): any {
    return {
      code: productData.code,
      name: productData.name,
      account_group: 14, // Mercancías (estándar para productos)
      type: 'Product',
      stock_control: true,
      tax_classification: 'Taxed',
      taxes: [{ id: 13156 }], // IVA 19% Colombia
      prices: [{
        currency_code: 'COP',
        price_list: { position: 1, value: Math.round(productData.price) }
      }],
      unit: 'UN', // Unidad
      unit_label: 'Unidad'
    };
  }

  private async createProductInSiigo(productData: any): Promise<{ success: boolean; siigoId?: string; error?: string }> {
    // TODO: Implementar llamada real a SIIGO API
    // Simulación por ahora
    return {
      success: true,
      siigoId: `siigo_${Date.now()}`
    };
  }

  private mapOrderToSiigoInvoice(order: any): any {
    // Mapear orden de Supabase a formato de factura SIIGO
    return {
      document: {
        id: 1 // Factura de venta
      },
      date: new Date().toISOString().split('T')[0],
      customer: {
        person_type: 'Person',
        id_type: 'CC',
        identification: order.customer_identification || '123456789',
        name: [order.customer_name || 'Cliente General']
      },
      cost_center: 235, // Centro de costos por defecto
      seller: 1,
      observations: `Pedido #${order.id}`,
      items: order.order_items.map((item: any) => ({
        code: item.products.sku,
        description: item.products.name,
        quantity: item.quantity,
        price: Math.round(item.price / 100), // Convertir cents a pesos
        taxes: [{ id: 13156 }] // IVA 19%
      }))
    };
  }

  private async createInvoiceInSiigo(invoiceData: any): Promise<{ success: boolean; invoiceId?: string; error?: string }> {
    // TODO: Implementar llamada real a SIIGO API
    return {
      success: true,
      invoiceId: `inv_${Date.now()}`
    };
  }

  private async createProductVariant(baseProductId: string, variant: ProductVariant): Promise<any> {
    const { data, error } = await supabase
      .from('product_variants')
      .insert({
        base_product_id: baseProductId,
        variant_sku: variant.sku,
        attributes: variant.attributes,
        stock: variant.stock,
        price_adjustment: variant.priceAdjustment
      })
      .select()
      .single();

    return { success: !error, data, error };
  }

  private generateSlug(name: string): string {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .trim();
  }

  private determineTaxCategory(productData: CreateProductData): string {
    // Lógica para determinar categoría de impuestos colombiana
    if (productData.category?.toLowerCase().includes('medical')) {
      return 'medical'; // IVA exento
    }
    return 'eyewear'; // IVA 19%
  }

  private async getDefaultCategoryId(): Promise<string> {
    const { data } = await supabase
      .from('categories')
      .select('id')
      .limit(1)
      .single();
    
    return data?.id || '00000000-0000-0000-0000-000000000000';
  }

  private async getDefaultBrandId(): Promise<string> {
    const { data } = await supabase
      .from('brands')
      .select('id')
      .limit(1)
      .single();
    
    return data?.id || '00000000-0000-0000-0000-000000000000';
  }

  private async compensateProductCreation(siigoId: string): Promise<void> {
    // TODO: Implementar eliminación en SIIGO
    console.log(`Compensating product creation: ${siigoId}`);
  }
}