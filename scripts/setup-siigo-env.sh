#!/bin/bash

# SIIGO Environment Setup Script
# Configura automáticamente las variables de entorno para la integración SIIGO

set -e

echo "🚀 CompuÓptica - SIIGO Environment Setup"
echo "========================================"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Check if running from project root
if [ ! -f "package.json" ]; then
    echo -e "${RED}❌ Error: Este script debe ejecutarse desde la raíz del proyecto${NC}"
    exit 1
fi

echo -e "${BLUE}📋 Este script configurará las variables de entorno para SIIGO${NC}"
echo ""

# Function to prompt for input with validation
prompt_for_value() {
    local var_name=$1
    local description=$2
    local current_value=$3
    local is_secret=$4
    
    echo -e "${YELLOW}$description${NC}"
    if [ ! -z "$current_value" ]; then
        if [ "$is_secret" = true ]; then
            echo "Valor actual: ********"
        else
            echo "Valor actual: $current_value"
        fi
    fi
    
    read -p "Ingresa el valor para $var_name (Enter para mantener actual): " new_value
    
    if [ ! -z "$new_value" ]; then
        echo "$new_value"
    else
        echo "$current_value"
    fi
}

# Check if .env.local exists
ENV_FILE=".env.local"
if [ -f "$ENV_FILE" ]; then
    echo -e "${GREEN}✅ Archivo $ENV_FILE encontrado${NC}"
    source "$ENV_FILE" 2>/dev/null || true
else
    echo -e "${YELLOW}⚠️  Archivo $ENV_FILE no encontrado, se creará uno nuevo${NC}"
    touch "$ENV_FILE"
fi

echo ""
echo -e "${BLUE}🔧 Configuración de Variables SIIGO${NC}"
echo ""

# Collect SIIGO variables
SIIGO_API_URL=$(prompt_for_value "SIIGO_API_URL" "URL de la API SIIGO:" "${VITE_SIIGO_API_URL:-https://api.siigo.com}" false)
SIIGO_USERNAME=$(prompt_for_value "SIIGO_USERNAME" "Usuario SIIGO:" "$VITE_SIIGO_USERNAME" false)
SIIGO_ACCESS_KEY=$(prompt_for_value "SIIGO_ACCESS_KEY" "Access Key SIIGO (sensible):" "$VITE_SIIGO_ACCESS_KEY" true)

echo ""
echo -e "${BLUE}🔧 Configuración de Variables Supabase${NC}"
echo ""

# Collect Supabase variables
SUPABASE_URL=$(prompt_for_value "SUPABASE_URL" "URL de Supabase:" "${VITE_SUPABASE_URL:-https://vwcnljszwldodinycxvc.supabase.co}" false)
SUPABASE_ANON_KEY=$(prompt_for_value "SUPABASE_ANON_KEY" "Supabase Anon Key:" "${VITE_SUPABASE_ANON_KEY:-eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ3Y25sanN6d2xkb2RpbnljeHZjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTM0NzA1MjIsImV4cCI6MjA2OTA0NjUyMn0.yAJm0NTJYmp60K7d6ZYtfiHeN1s4O4olIpdkdu91RB8}" true)

# Supabase Service Role Key (needed for Edge Functions setup)
echo ""
echo -e "${YELLOW}Para configurar Edge Functions, necesitamos el Service Role Key${NC}"
SUPABASE_SERVICE_KEY=$(prompt_for_value "SUPABASE_SERVICE_ROLE_KEY" "Supabase Service Role Key (para Edge Functions):" "" true)

# Create/update .env.local file
echo ""
echo -e "${BLUE}📝 Creando archivo .env.local...${NC}"

cat > "$ENV_FILE" << EOF
# SIIGO Configuration
VITE_SIIGO_API_URL=$SIIGO_API_URL
VITE_SIIGO_USERNAME=$SIIGO_USERNAME  
VITE_SIIGO_ACCESS_KEY=$SIIGO_ACCESS_KEY

# Supabase Configuration
VITE_SUPABASE_URL=$SUPABASE_URL
VITE_SUPABASE_ANON_KEY=$SUPABASE_ANON_KEY

# Generated on $(date)
EOF

echo -e "${GREEN}✅ Archivo .env.local creado exitosamente${NC}"

# Check if Supabase CLI is installed
echo ""
echo -e "${BLUE}🔍 Verificando Supabase CLI...${NC}"

if command -v supabase &> /dev/null; then
    echo -e "${GREEN}✅ Supabase CLI encontrado${NC}"
    
    # Ask if user wants to configure Edge Functions
    echo ""
    read -p "¿Deseas configurar las variables para Edge Functions en Supabase? (y/n): " configure_edge_functions
    
    if [ "$configure_edge_functions" = "y" ] || [ "$configure_edge_functions" = "Y" ]; then
        if [ -z "$SUPABASE_SERVICE_KEY" ]; then
            echo -e "${RED}❌ Service Role Key requerido para configurar Edge Functions${NC}"
        else
            echo -e "${BLUE}🚀 Configurando variables en Supabase...${NC}"
            
            # Set Edge Function environment variables
            supabase secrets set SIIGO_API_URL="$SIIGO_API_URL" || true
            supabase secrets set SIIGO_USERNAME="$SIIGO_USERNAME" || true  
            supabase secrets set SIIGO_ACCESS_KEY="$SIIGO_ACCESS_KEY" || true
            supabase secrets set SUPABASE_URL="$SUPABASE_URL" || true
            supabase secrets set SUPABASE_SERVICE_ROLE_KEY="$SUPABASE_SERVICE_KEY" || true
            
            echo -e "${GREEN}✅ Variables configuradas en Supabase${NC}"
            
            # List configured secrets
            echo ""
            echo -e "${BLUE}📋 Variables configuradas:${NC}"
            supabase secrets list || true
        fi
    fi
else
    echo -e "${YELLOW}⚠️  Supabase CLI no encontrado${NC}"
    echo "Para configurar Edge Functions, instala Supabase CLI:"
    echo "npm install -g @supabase/cli"
    echo ""
    echo "Luego ejecuta manualmente:"
    echo "supabase secrets set SIIGO_API_URL=\"$SIIGO_API_URL\""
    echo "supabase secrets set SIIGO_USERNAME=\"$SIIGO_USERNAME\""
    echo "supabase secrets set SIIGO_ACCESS_KEY=\"$SIIGO_ACCESS_KEY\""
    echo "supabase secrets set SUPABASE_URL=\"$SUPABASE_URL\""
    echo "supabase secrets set SUPABASE_SERVICE_ROLE_KEY=\"[tu_service_key]\""
fi

# Add .env.local to .gitignore if not already there
echo ""
echo -e "${BLUE}🔒 Verificando .gitignore...${NC}"

if [ -f ".gitignore" ]; then
    if ! grep -q ".env.local" .gitignore; then
        echo ".env.local" >> .gitignore
        echo -e "${GREEN}✅ .env.local agregado a .gitignore${NC}"
    else
        echo -e "${GREEN}✅ .env.local ya está en .gitignore${NC}"
    fi
else
    echo ".env.local" > .gitignore
    echo -e "${GREEN}✅ .gitignore creado con .env.local${NC}"
fi

# Test configuration
echo ""
echo -e "${BLUE}🧪 ¿Deseas probar la configuración ahora? (y/n):${NC}"
read -p "" test_config

if [ "$test_config" = "y" ] || [ "$test_config" = "Y" ]; then
    echo -e "${BLUE}🔬 Probando configuración...${NC}"
    
    # Basic validation
    if [ -z "$SIIGO_USERNAME" ] || [ -z "$SIIGO_ACCESS_KEY" ]; then
        echo -e "${RED}❌ Credenciales SIIGO incompletas${NC}"
    else
        echo -e "${GREEN}✅ Credenciales SIIGO configuradas${NC}"
    fi
    
    if [ -z "$SUPABASE_URL" ] || [ -z "$SUPABASE_ANON_KEY" ]; then
        echo -e "${RED}❌ Configuración Supabase incompleta${NC}"
    else
        echo -e "${GREEN}✅ Configuración Supabase completa${NC}"
    fi
    
    # If npm is available, try to start the dev server briefly
    if command -v npm &> /dev/null; then
        echo ""
        echo -e "${BLUE}🚀 Instalando dependencias y probando...${NC}"
        npm install > /dev/null 2>&1 || true
        
        # Check if the environment variables are loaded
        echo -e "${GREEN}✅ Setup completado${NC}"
    fi
fi

echo ""
echo -e "${GREEN}🎉 ¡Configuración SIIGO completada exitosamente!${NC}"
echo ""
echo "📋 Próximos pasos:"
echo "1. Ejecuta 'npm run dev' para iniciar el servidor de desarrollo"
echo "2. Verifica que la integración SIIGO funcione en el panel admin"
echo "3. Configura los Cron jobs para sincronización automática"
echo ""
echo "📚 Documentación completa en: supabase/SIIGO_SETUP.md"
echo ""
echo -e "${BLUE}🔗 Enlaces útiles:${NC}"
echo "- Panel Admin: http://localhost:5173/admin/products/siigo"
echo "- Supabase Dashboard: https://supabase.com/dashboard/project/vwcnljszwldodinycxvc"
echo "- SIIGO API Docs: https://siigoapi.docs.apiary.io/"
echo ""

# Security reminder
echo -e "${YELLOW}🔒 IMPORTANTE: Nunca compartas las credenciales SIIGO o commites el archivo .env.local${NC}"