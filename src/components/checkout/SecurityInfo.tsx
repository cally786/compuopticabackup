import React from 'react'
import { ShieldCheckIcon } from '@heroicons/react/24/outline'

export const SecurityInfo: React.FC = () => (
  <div className="bg-green-50 border border-green-200 rounded-lg p-4">
    <div className="flex items-start gap-3">
      <ShieldCheckIcon className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
      <div>
        <h4 className="text-sm font-medium text-green-900 mb-1">
          Compra 100% segura
        </h4>
        <ul className="text-xs text-green-700 space-y-1">
          <li>• Todos tus datos están protegidos con encriptación SSL</li>
          <li>• No almacenamos información de tarjetas de crédito</li>
          <li>• Procesamiento seguro con Wompi certificado PCI DSS</li>
          <li>• Garantía de devolución de 30 días</li>
        </ul>
      </div>
    </div>
  </div>
)