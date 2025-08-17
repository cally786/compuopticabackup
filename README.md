# CompuÓptica E-commerce - Production Ready

🚀 **E-commerce de monturas compilado y listo para hosting básico colombiano**

## 📦 Contenido

Este repositorio contiene la **versión de producción** del e-commerce CompuÓptica, optimizada para deployment en hosting básico.

### 📁 Estructura:
```
compuoptica-ecommerce/
├── dist/                    # 🎯 Aplicación compilada (SUBIR A HOSTING)
│   ├── index.html          # Página principal
│   ├── assets/             # CSS y JavaScript optimizados
│   ├── images/             # Imágenes procesadas
│   └── manifest.json       # PWA manifest
├── .env                    # Variables de entorno (Supabase + Wompi)
├── package.json            # Dependencias (solo para builds futuros)
└── README.md               # Esta documentación
```

## 🚀 Deployment Rápido

### Opción 1: Hosting Básico Colombiano
1. **Comprimir carpeta `dist/`**
2. **Subir a hosting via cPanel/FTP**
3. **Extraer en `public_html/`**
4. **¡Listo!** - Tu e-commerce está online

### Opción 2: Netlify (Gratis)
```bash
# Drag & drop la carpeta dist/ en netlify.com
```

## 💰 Costos de Hosting

| Hosting | Precio/mes | Compatible |
|---------|------------|------------|
| Hostinger Colombia | $3-8 | ✅ |
| SiteGround | $6-12 | ✅ |
| Bluehost | $5-10 | ✅ |
| Netlify | $0 | ✅ |

## 🔧 Tecnología

- **Frontend**: React compilado a HTML/CSS/JS estático
- **Backend**: Supabase (PostgreSQL + APIs)
- **Pagos**: Wompi (gateway colombiano)
- **Hosting**: Compatible con cualquier servidor básico

## 📊 Performance

- **HTML**: 9.93 KB (gzip: 3.33 KB)
- **CSS**: 79.87 KB (gzip: 12.11 KB)
- **JS**: 1.27 MB (gzip: 327.30 KB)
- **PWA**: Service Worker incluido
- **SEO**: Optimizado para Colombia

## ⚙️ Variables de Entorno

El archivo `.env` contiene:
- Credenciales Supabase (database)
- Claves Wompi (pagos)
- Configuración de sandbox/producción

## 🛠️ Builds Futuros

Si necesitas hacer cambios:
```bash
npm install          # Reinstalar dependencias
npm run build        # Generar nuevo dist/
```

## 📞 Soporte

- **Supabase**: https://vwcnljszwldodinycxvc.supabase.co
- **Hosting**: Cualquier hosting básico con HTML/CSS/JS
- **Dominio**: Configurar DNS hacia tu hosting

---

**✅ Aplicación probada y funcionando** - Lista para Colombia 🇨🇴
