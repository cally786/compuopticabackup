import React from 'react';
import { EnvelopeIcon } from '@heroicons/react/24/outline';

const ContactPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero Section */}
      <section className="bg-primary-600 text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h1 className="text-4xl md:text-5xl font-bold mb-4">
              Contáctanos
            </h1>
            <p className="text-xl max-w-3xl mx-auto">
              Estamos aquí para ayudarte. Escríbenos por correo o WhatsApp y te responderemos pronto.
            </p>
          </div>
        </div>
      </section>
      {/* Simple Contact Section (email + WhatsApp) */}
      <section className="py-16">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white rounded-2xl shadow-lg p-8 text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-primary-100 rounded-full mb-4">
              <EnvelopeIcon className="w-8 h-8 text-primary-600" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">
              Contáctanos
            </h2>
            <p className="text-gray-600 mb-6">Escríbenos y te ayudamos con gusto.</p>
            <div className="space-y-4">
              <a
                href="mailto:contacto@lunara.co"
                className="block w-full md:w-auto mx-auto bg-primary-600 hover:bg-primary-700 text-white py-3 px-6 rounded-lg font-semibold transition-colors duration-200"
              >
                contacto@lunara.co
              </a>
              <a
                href="https://wa.me/573000000000"
                target="_blank"
                rel="noopener noreferrer"
                className="block w-full md:w-auto mx-auto border border-primary-600 text-primary-600 hover:bg-primary-50 py-3 px-6 rounded-lg font-semibold transition-colors duration-200"
              >
                Escríbenos por WhatsApp
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default ContactPage;
