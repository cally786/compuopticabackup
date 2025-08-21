#!/bin/bash
# Docker entrypoint para CompuÓptica

echo "🚀 Iniciando CompuÓptica en Docker..."
echo "📁 Directorio: $(pwd)"
echo "👤 Usuario: $(whoami)"
echo "🔧 Node version: $(node --version)"
echo "📦 NPM version: $(npm --version)"

# Verificar archivos importantes
echo "📋 Verificando archivos..."
if [ -f "package.json" ]; then
    echo "✅ package.json encontrado"
else
    echo "❌ package.json no encontrado"
    exit 1
fi

if [ -f ".env" ]; then
    echo "✅ .env encontrado"
    echo "🔑 Variables cargadas:"
    grep -v "ACCESS_KEY\|PRIVATE_KEY\|SECRET" .env | head -5
else
    echo "⚠️ .env no encontrado - usando valores por defecto"
fi

# Instalar/actualizar dependencias si es necesario
if [ ! -d "node_modules" ] || [ "package.json" -nt "node_modules/.package-lock.json" ]; then
    echo "📦 Instalando dependencias..."
    npm ci
fi

# Función para iniciar debug server en background
start_debug_server() {
    echo "🔧 Iniciando debug server en puerto 8080..."
    node debug-server.js &
    DEBUG_PID=$!
    echo "🔧 Debug server PID: $DEBUG_PID"
}

# Función para limpiar procesos al salir
cleanup() {
    echo "🧹 Limpiando procesos..."
    if [ ! -z "$DEBUG_PID" ]; then
        kill $DEBUG_PID 2>/dev/null
    fi
    exit 0
}

# Configurar trap para limpieza
trap cleanup SIGTERM SIGINT

# Verificar el comando a ejecutar
case "$1" in
    "dev"|"")
        echo "🔥 Iniciando en modo desarrollo..."
        start_debug_server
        exec npm run dev -- --host 0.0.0.0 --port 5173
        ;;
    "build")
        echo "🏗️ Construyendo aplicación..."
        exec npm run build
        ;;
    "preview")
        echo "👀 Iniciando preview..."
        exec npm run preview -- --host 0.0.0.0 --port 3000
        ;;
    "test")
        echo "🧪 Ejecutando tests..."
        exec npm test
        ;;
    *)
        echo "🚀 Ejecutando comando personalizado: $@"
        exec "$@"
        ;;
esac