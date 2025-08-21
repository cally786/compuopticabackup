# CompuÓptica Ecommerce 🥽

Ecommerce moderno de monturas oftálmicas construido con React, TypeScript, Vite y Supabase.

## 🚀 Características

- ✅ **Catálogo completo** de monturas con filtros avanzados
- ✅ **Carrito de compras** persistente con Zustand
- ✅ **Autenticación completa** con Supabase Auth
- ✅ **Pagos seguros** con Wompi (Colombia)
- ✅ **Panel de administración** completo
- ✅ **Integración Siigo** para inventario y facturación
- ✅ **PWA** con Service Worker
- ✅ **SEO optimizado** para Colombia

## 🛠️ Stack Tecnológico

### Frontend
- **React 18** + TypeScript
- **Vite** para desarrollo y build
- **Tailwind CSS v4** para estilos
- **Zustand** para state management
- **React Router v6** para navegación
- **React Hook Form** para formularios

### Backend & Base de Datos
- **Supabase** (PostgreSQL + Auth + Storage)
- **Row Level Security** para protección de datos
- **Edge Functions** para lógica de servidor

### Servicios Externos
- **Wompi** - Pagos (Colombia)
- **Siigo** - ERP y facturación
- **Netlify** - Hosting y CDN

## 🏗️ Instalación y Desarrollo

### Prerrequisitos
- Node.js 18+
- npm o yarn
- Cuenta Supabase
- Credenciales Wompi

### Setup Local

```bash
# 1. Clonar repositorio
git clone https://github.com/tuusuario/compuoptica-ecommerce.git
cd compuoptica-ecommerce

# 2. Instalar dependencias
npm install

# 3. Configurar variables de entorno
cp .env.example .env.local
# Editar .env.local con tus credenciales

# 4. Iniciar servidor de desarrollo
npm run dev
```

### Variables de Entorno Requeridas

```env
# Supabase
VITE_SUPABASE_URL=tu_supabase_url
VITE_SUPABASE_ANON_KEY=tu_supabase_anon_key

# Wompi Payments
VITE_WOMPI_PUBLIC_KEY=tu_wompi_public_key
VITE_WOMPI_ENVIRONMENT=sandbox

# Siigo ERP
SIIGO_API_URL=https://api.siigo.com
SIIGO_USERNAME=tu_siigo_user
SIIGO_ACCESS_KEY=tu_siigo_key
```

## 📦 Scripts Disponibles

```bash
# Desarrollo
npm run dev          # Servidor de desarrollo (puerto 5173)
npm run build        # Build para producción
npm run preview      # Preview del build de producción
npm run type-check   # Verificación de tipos TypeScript
```

## 🚀 Deploy en Netlify

### Deploy Automático
1. Conectar repositorio GitHub a Netlify
2. Configurar variables de entorno en Netlify dashboard
3. Deploy automático en cada push a main

### Deploy Manual
```bash
npm run build
# Subir carpeta dist/ a Netlify
```

## 📁 Estructura del Proyecto

```
src/
├── components/          # Componentes reutilizables
│   ├── ui/             # Componentes UI básicos
│   ├── features/       # Componentes de funcionalidades
│   ├── auth/           # Componentes de autenticación
│   └── layout/         # Layout y navegación
├── pages/              # Páginas de la aplicación
├── hooks/              # Custom React hooks
├── services/           # Servicios y APIs
├── stores/             # Zustand stores
├── types/              # Definiciones TypeScript
└── utils/              # Utilidades y helpers
```

## 🔐 Seguridad

- ✅ Variables de entorno para credenciales sensibles
- ✅ Row Level Security en Supabase
- ✅ Validación de formularios
- ✅ Headers de seguridad configurados
- ✅ HTTPS obligatorio en producción

## 📈 Performance

- ✅ Code splitting automático
- ✅ Lazy loading de componentes
- ✅ CDN global con Netlify
- ✅ Optimización de imágenes
- ✅ Service Worker para cache

## 🇨🇴 Específico para Colombia

- ✅ Integración con Wompi (pasarela de pagos colombiana)
- ✅ Integración con Siigo (ERP colombiano)
- ✅ Validación de cédulas y NIT
- ✅ Direcciones colombianas (departamentos/ciudades)
- ✅ Precios en COP
- ✅ Dominio .co disponible

## 📄 Licencia

© 2024 CompuÓptica. Todos los derechos reservados.

---

🚀 **Desarrollado con ❤️ para el mercado colombiano de óptica**
