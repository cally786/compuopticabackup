# 🧾 SIIGO Invoice Integration - Setup Guide

## 📋 Estado Actual
- ✅ **Configurado**: Servicio completo con logs detallados
- 🎭 **Modo**: MOCK (no crea facturas reales)
- 📊 **Logs**: Muestra exactamente qué se enviaría a SIIGO
- 🔄 **Integrado**: Con flujo de pagos Wompi

## 🚀 Para Activar Facturación Real

### 1. Obtener Credenciales SIIGO
1. Ir a **SIIGO Nube** → **Configuración** → **API**
2. Generar **Access Key**
3. Copiar tu **email de SIIGO** y el **Access Key**

### 2. Configurar Variables de Entorno
En el archivo `.env`, cambiar:

```env
# Cambiar estas 4 líneas:
VITE_SIIGO_ENVIRONMENT=production
VITE_SIIGO_USERNAME=tu_email@empresa.com
VITE_SIIGO_ACCESS_KEY=tu_access_key_real
VITE_SIIGO_INVOICE_ENABLED=true
```

### 3. Preparar Inventario SIIGO
**IMPORTANTE**: Los SKUs de tus productos deben existir en SIIGO.

#### Verificar SKUs:
1. En SIIGO Nube → **Inventario** → **Productos**
2. Asegurarte que cada SKU de CompuÓptica exista
3. Si no existe, crearlo en SIIGO

#### Ejemplo de SKUs que se enviarían:
```javascript
// Basado en tu inventario actual:
items: [
  {
    code: "MONT-001", // Este SKU DEBE existir en SIIGO
    description: "Montura Ray-Ban Aviator",
    quantity: 1,
    price: 150000
  }
]
```

## 📋 Campos Obligatorios Según SIIGO API

### Cliente
```javascript
customer: {
  identification: "12345678" // Cédula o NIT (obligatorio)
}
```

### Productos
```javascript
items: [
  {
    code: "SKU-123",     // OBLIGATORIO - debe existir en SIIGO
    quantity: 1,         // OBLIGATORIO
    price: 50000,        // OBLIGATORIO
    description: "..."   // Opcional
  }
]
```

### Pago
```javascript
payments: [
  {
    id: 5636,           // ID método de pago (consultar /payment-types)
    value: 50000,       // OBLIGATORIO - valor total
    due_date: "2024-01-15" // Solo si el método requiere vencimiento
  }
]
```

## 🔧 IDs de Referencia SIIGO

### Tipos de Documento
- `1` = Factura de venta
- `4` = Nota crédito
- `5` = Nota débito

### Tipos de Identificación
- `13` = Cédula de ciudadanía
- `31` = NIT

### Impuestos Comunes
- `13156` = IVA 19%
- `13158` = IVA 5%

### Métodos de Pago (aproximados)
- `5636` = Pago online/tarjeta
- `5637` = Transferencia bancaria
- `5638` = Efectivo

**NOTA**: Estos IDs pueden variar por empresa. Consultar con:
- `GET /v1/payment-types` para métodos de pago
- `GET /v1/taxes` para impuestos

## 📊 Logs de Desarrollo

Cuando hagas un pago, verás logs como:
```
🧾 ========== SIIGO INVOICE CREATION ==========
🔧 Environment: sandbox
✅ Invoice Enabled: false
👤 SIIGO Username: TU_EMAIL_SIIGO_AQUI
🔑 Has Access Key: NO

📋 PAYLOAD QUE SE ENVIARÍA A SIIGO:
{
  "document": { "id": 1 },
  "date": "2024-01-15",
  "customer": { "identification": "12345678" },
  "items": [
    {
      "code": "MONT-001",
      "description": "Montura Ray-Ban",
      "quantity": 1,
      "price": 150000,
      "taxes": [{ "id": 13156 }]
    }
  ],
  "payments": [
    {
      "id": 5636,
      "value": 150000,
      "due_date": "2024-01-15"
    }
  ]
}

🔄 API CALL QUE SE HARÍA:
POST https://api.siigo.com/v1/invoices
```

## 🗑️ Eliminar Facturas de Prueba

### Cuándo se puede eliminar:
- ✅ Si NO tiene CUFE
- ✅ Si NO fue enviada a DIAN
- ✅ Si está en estado "Guardada" o "Error"

### Cuándo NO se puede eliminar:
- ❌ Si ya tiene CUFE asignado
- ❌ Si ya fue enviada a DIAN
- ❌ Si está "Aprobada" o "Procesada"

### Código para eliminar:
```javascript
const result = await siigoService.deleteInvoice(invoiceId)
```

### En SIIGO Nube:
1. **Ventas** → **Facturas de venta**
2. Buscar la factura por número
3. Si no tiene CUFE → **Más** → **Eliminar**
4. Si tiene CUFE → Crear **Nota Crédito**

## 🎯 Flujo Completo

1. **Usuario hace pago** → Wompi procesa
2. **Pago exitoso** → Se crea orden en BD
3. **Factura SIIGO** se crea automáticamente en background
4. **Usuario ve confirmación** → Puede eliminar factura de prueba

## ⚠️ Consideraciones Importantes

### Para Desarrollo:
- Usar `stamp.send: false` (no enviar a DIAN)
- Usar `mail.send: false` (no enviar email)
- Eliminar facturas inmediatamente después de crear

### Para Producción:
- Usar `stamp.send: true` (enviar a DIAN)
- Usar `mail.send: true` (enviar al cliente)
- NO eliminar facturas (usar notas crédito)

## 🔍 Troubleshooting

### Error: "Cliente no existe"
- Crear cliente en SIIGO primero
- O usar creación automática de cliente en payload

### Error: "Producto no existe"
- Verificar que el SKU existe en inventario SIIGO
- Crear producto en SIIGO si no existe

### Error: "Método de pago inválido"
- Consultar `GET /v1/payment-types`
- Usar ID válido para tu empresa

### Error: "Token inválido"
- Verificar credenciales en `.env`
- Regenerar Access Key en SIIGO

## 📞 Soporte

- **SIIGO API Docs**: https://siigoapi.docs.apiary.io/
- **Portal Clientes**: https://portaldeclientes.siigo.com/
- **Soporte SIIGO**: 018000 111 884