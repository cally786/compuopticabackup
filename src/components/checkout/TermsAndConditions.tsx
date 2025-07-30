import React from 'react'
import { ExclamationTriangleIcon } from '@heroicons/react/24/outline'

interface TermsAndConditionsProps {
  acceptTerms: boolean
  acceptPrivacy: boolean
  subscribeNewsletter: boolean
  errors: {
    acceptTerms?: string
    acceptPrivacy?: string
  }
  onAcceptTermsChange: (value: boolean) => void
  onAcceptPrivacyChange: (value: boolean) => void
  onSubscribeNewsletterChange: (value: boolean) => void
}

export const TermsAndConditions: React.FC<TermsAndConditionsProps> = ({
  acceptTerms,
  acceptPrivacy,
  subscribeNewsletter,
  errors,
  onAcceptTermsChange,
  onAcceptPrivacyChange,
  onSubscribeNewsletterChange
}) => (
  <div className="space-y-4 pt-6 border-t border-gray-200">
    <div className="space-y-3">
      <div className="flex items-start gap-3">
        <div className="flex items-center h-5">
          <input
            id="accept-terms"
            type="checkbox"
            checked={acceptTerms}
            onChange={(e) => onAcceptTermsChange(e.target.checked)}
            className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500 focus:ring-2"
          />
        </div>
        <div className="ml-3 text-sm">
          <label htmlFor="accept-terms" className="font-medium text-gray-700 cursor-pointer">
            Acepto los <a href="/terms" className="text-blue-600 hover:text-blue-800">términos y condiciones</a>
          </label>
          {errors.acceptTerms && (
            <p className="text-red-600 text-xs mt-1 flex items-center gap-1">
              <ExclamationTriangleIcon className="w-3 h-3" />
              {errors.acceptTerms}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-start gap-3">
        <div className="flex items-center h-5">
          <input
            id="accept-privacy"
            type="checkbox"
            checked={acceptPrivacy}
            onChange={(e) => onAcceptPrivacyChange(e.target.checked)}
            className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500 focus:ring-2"
          />
        </div>
        <div className="ml-3 text-sm">
          <label htmlFor="accept-privacy" className="font-medium text-gray-700 cursor-pointer">
            Acepto la <a href="/privacy" className="text-blue-600 hover:text-blue-800">política de privacidad</a>
          </label>
          {errors.acceptPrivacy && (
            <p className="text-red-600 text-xs mt-1 flex items-center gap-1">
              <ExclamationTriangleIcon className="w-3 h-3" />
              {errors.acceptPrivacy}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-start gap-3">
        <div className="flex items-center h-5">
          <input
            id="subscribe-newsletter"
            type="checkbox"
            checked={subscribeNewsletter}
            onChange={(e) => onSubscribeNewsletterChange(e.target.checked)}
            className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500 focus:ring-2"
          />
        </div>
        <div className="ml-3 text-sm">
          <label htmlFor="subscribe-newsletter" className="text-gray-700 cursor-pointer">
            Quiero recibir ofertas y novedades por email
          </label>
        </div>
      </div>
    </div>
  </div>
)