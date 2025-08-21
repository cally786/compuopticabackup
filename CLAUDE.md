# CLAUDE.md - CompuÓptica Ecommerce

## 📋 PROJECT OVERVIEW
Ecommerce moderno de monturas enfocado en experiencia de usuario y conversión. Stack: React + TypeScript + Vite + Tailwind CSS v4 + Supabase. Try-on virtual queda para fase futura.

### 🧠 ULTRATHINK
**Ultrathink** se refiere a un enfoque de pensamiento profundo y análisis exhaustivo. No es una metodología formal, sino una forma de abordar los problemas con mayor profundidad, considerando múltiples variables, casos edge, optimizaciones y el contexto completo del negocio. Aplicamos ultrathink para diseñar soluciones robustas y escalables desde el primer momento.

## 🌐 SERVER ACCESS PROTOCOL
**Always use the Playwright MCP when possible to access the server**
- First check Docker status/containers
- Then access the server through the browser

## ⚠️ REGLA CRÍTICA DE DESARROLLO
**DESPUÉS DE CADA CAMBIO O ARREGLO EN EL CÓDIGO, SIEMPRE VERIFICAR LOS LOGS DE DOCKER:**

```bash
# Verificar que el contenedor está corriendo
docker ps | grep compuoptica

# Ver logs actuales del contenedor  
docker logs compuoptica-dev

# Ver logs en tiempo real
docker logs -f compuoptica-dev --tail 20
```

**Esta verificación es OBLIGATORIA para:**
- ✅ Confirmar que los cambios no rompieron nada
- ✅ Detectar errores de sintaxis o runtime
- ✅ Verificar que el hot reload funciona
- ✅ Asegurar que la aplicación se recarga sin problemas

## 🔑 SUPABASE CONFIGURATION

### Database Connection Details
- **Project URL**: `https://vwcnljszwldodinycxvc.supabase.co`
- **Project Reference**: `vwcnljszwldodinycxvc`
- **Access Token**: `sbp_cd39089e5a664efd8c2bbd8623ba65e8ad052633`
- **Anon Key**: `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ3Y25sanN6d2xkb2RpbnljeHZjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTM0NzA1MjIsImV4cCI6MjA2OTA0NjUyMn0.yAJm0NTJYmp60K7d6ZYtfiHeN1s4O4olIpdkdu91RB8`

### MCP Configuration
The project is configured with Supabase MCP server for database operations:
- **Configuration File**: `.mcp.json` (local to project)
- **Access Level**: Full read/write permissions
- **Project Scoped**: Yes, restricted to project `vwcnljszwldodinycxvc`

#### To activate MCP for this project:
```bash
# From the project root directory
export CLAUDE_MCP_CONFIG=$(pwd)/.mcp.json
# Or set via Claude Code workspace settings
```

### ⚠️ IMPORTANT MCP USAGE RULE
**ALWAYS use the Supabase MCP server for ALL database operations.** When discussing or performing any Supabase-related tasks:
- ✅ Use MCP commands for creating tables, schemas, queries
- ✅ Use MCP for data insertion, updates, and management  
- ✅ Use MCP for database structure modifications
- ❌ Do NOT provide manual SQL commands to run outside MCP
- ❌ Do NOT suggest using Supabase dashboard for operations that MCP can handle

## 🏗️ DATABASE SCHEMA OVERVIEW

### Core Tables (Created ✅)
1. **user_profiles** - Extended user management with roles
2. **categories** - Product categories with nested hierarchy
3. **brands** - Eyewear brands with complete metadata
4. **products** - Main product catalog with full-text search
5. **product_images** - Multiple images per product with CDN optimization
6. **orders** - Customer orders with complete lifecycle
7. **order_items** - Items within each order with product snapshots
8. **order_status_history** - Complete order tracking and audit
9. **user_sessions** - User behavior analytics
10. **product_visits** - Product engagement tracking

## 🎯 DEVELOPMENT STATUS

### ✅ Completed
- Project setup (Vite + React + TypeScript)
- Tailwind CSS v4 configuration
- MCP Supabase configuration
- Complete database schema implementation via MCP
- Landing page with hero section and featured products
- Responsive layout with Header/Footer
- Zustand cart store setup

### 🔄 In Progress
- Row Level Security (RLS) policies implementation
- Product data seeding strategy

### 📋 Pending
- Supabase client architecture
- Product catalog UI with advanced filtering
- Shopping cart and checkout flow
- Wompi payment integration
- Admin panel development

## 🛠️ TECH STACK

### Frontend
- **React 18** with TypeScript
- **Vite** for build tooling
- **Tailwind CSS v4** with native plugin
- **Zustand** for state management
- **React Router v6** for navigation
- **React Hook Form** for forms
- **Heroicons** for icons

### Backend & Database
- **Supabase** (PostgreSQL + Auth + Storage)
- **MCP Server** for database operations
- **Row Level Security** for data protection

### Analytics & Optimization
- **User session tracking** for behavior analysis
- **Product visit analytics** for conversion optimization
- **Performance monitoring** with Core Web Vitals
- **SEO optimization** with meta tags and structured data

### Payments
- **Wompi** (Colombian payment gateway - lowest fees)
- **Alternative**: PayU Colombia

## 📁 PROJECT STRUCTURE
```
src/
├── components/
│   ├── ui/           # Reusable UI components
│   ├── layout/       # Header, Footer, Layout
│   └── features/     # Feature-specific components
├── pages/
│   ├── Landing/      # Landing page components
│   ├── Catalog/      # Product catalog
│   ├── Product/      # Individual product pages
│   ├── Cart/         # Shopping cart
│   ├── Checkout/     # Checkout process
│   ├── Admin/        # Admin panel
│   └── Logistics/    # Logistics dashboard
├── hooks/            # Custom React hooks
├── services/         # API services (Supabase client)
├── stores/           # Zustand stores
├── types/            # TypeScript definitions
└── utils/            # Utility functions
```

## 🎨 DESIGN SYSTEM

### Colors (Tailwind v4 Custom Theme)
- **Primary**: Blue palette (#0ea5e9 base)
- **Gray**: Neutral grays for text and backgrounds
- **Semantic**: Green (success), Red (error), Yellow (warning)

### Typography
- **Font**: Inter (Google Fonts)
- **Sizes**: Responsive typography scale
- **Weights**: 300-900 range

### Components
- **Buttons**: `.btn-primary`, `.btn-secondary`, `.try-on-btn`
- **Cards**: `.card` with shadow and border
- **Forms**: `.input-field` with focus states

## 🚀 DEPLOYMENT STRATEGY

### Phase 1 (MVP)
- **Hosting**: Netlify (free tier)
- **Database**: Supabase (free tier)
- **CDN**: Built-in with Netlify
- **Cost**: $0/month

### Phase 2 (Growth)
- **Hosting**: Netlify Pro ($19/month)
- **Database**: Supabase Pro ($25/month)
- **Try-on**: Upgrade to Jeeliz ($200/month)
- **Total**: ~$250/month

## 📈 SUCCESS METRICS

### Conversion Targets
- **Product Page Views**: >8% add to cart rate
- **Cart to Purchase**: >65% completion rate
- **Mobile Conversion**: >3% overall conversion
- **Return Customer Rate**: >25% within 6 months

### E-commerce Analytics
- Average session duration >3 minutes
- Pages per session >4
- Product detail engagement >60%
- Email signup conversion >12%

## 🔧 DEVELOPMENT COMMANDS

### Frontend Development
```bash
# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview

# Type checking
npm run type-check

# Linting (when configured)
npm run lint
```

### Supabase CLI Commands

#### Authentication & Setup
```bash
# Login with access token
npx supabase login --token sbp_cd39089e5a664efd8c2bbd8623ba65e8ad052633

# List available projects
npx supabase projects list

# Link local project to remote
npx supabase link --project-ref vwcnljszwldodinycxvc

# Initialize local Supabase project
npx supabase init
```

#### Local Development
```bash
# Start local Supabase stack (PostgreSQL, API, Auth, Storage, etc.)
npx supabase start

# Stop local stack
npx supabase stop

# Reset local database (destructive)
npx supabase db reset

# Generate TypeScript types from database schema
npx supabase gen types typescript --local > src/types/supabase.ts
```

#### Database Management
```bash
# Create new migration
npx supabase migration new migration_name

# Apply migrations to local database
npx supabase db reset

# Push local schema changes to remote
npx supabase db push

# Pull remote schema to local
npx supabase db pull
```

#### Edge Functions
```bash
# Create new edge function
npx supabase functions new function_name

# Deploy edge function
npx supabase functions deploy function_name --project-ref vwcnljszwldodinycxvc

# Deploy specific function
npx supabase functions deploy sync-inventory --project-ref vwcnljszwldodinycxvc

# Test function locally
npx supabase functions serve

# Logs for deployed functions
npx supabase functions logs function_name --project-ref vwcnljszwldodinycxvc
```

#### Project Management
```bash
# Create new Supabase project
npx supabase projects create project_name

# List organizations
npx supabase orgs list

# Manage secrets
npx supabase secrets set NAME=value --project-ref vwcnljszwldodinycxvc
npx supabase secrets list --project-ref vwcnljszwldodinycxvc
```

#### Development Workflow
```bash
# Full local development setup
npx supabase init
npx supabase start
npx supabase link --project-ref vwcnljszwldodinycxvc

# Deploy changes to production
npx supabase db push --project-ref vwcnljszwldodinycxvc
npx supabase functions deploy --project-ref vwcnljszwldodinycxvc

# Generate types for frontend
npx supabase gen types typescript --project-id vwcnljszwldodinycxvc > src/types/supabase.ts
```

## 🔐 SECURITY CONSIDERATIONS

### Environment Variables
- All sensitive tokens in `.env.local`
- `.mcp.json` excluded from git
- Anon key safe for frontend use
- Access token never exposed to client

### Database Security
- Row Level Security enabled
- User roles properly defined
- Read-only operations for public data
- Admin operations require authentication

## 📞 SUPPORT & RESOURCES

### Documentation
- [Supabase Docs](https://supabase.com/docs)
- [Tailwind CSS v4](https://tailwindcss.com/docs)
- [React + TypeScript](https://react.dev/learn/typescript)
- [MediaPipe Web](https://mediapipe.dev/solutions/face_detection)

### Key Dependencies
- `@supabase/supabase-js` - Database client
- `tailwindcss` - Styling framework
- `@tailwindcss/vite` - Vite integration
- `zustand` - State management
- `react-router-dom` - Routing
- `react-hook-form` - Form handling

---

**Last Updated**: January 2025  
**Project Status**: Active Development  
**Next Milestone**: RLS Security Implementation & Data Seeding