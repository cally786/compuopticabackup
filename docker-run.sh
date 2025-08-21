#!/bin/bash
# Script simple para correr CompuÓptica en Docker

echo "🚀 CompuÓptica Docker Helper"
echo "============================="

# Verificar si Docker está corriendo
if ! docker info > /dev/null 2>&1; then
    echo "❌ Docker no está corriendo. Inicia Docker Desktop primero."
    exit 1
fi

case "$1" in
    "build")
        echo "🏗️  Construyendo imagen..."
        docker build -f Dockerfile.simple -t compuoptica-app .
        ;;
    "run")
        echo "🎯 Iniciando aplicación..."
        echo "📡 Será accesible en: http://localhost:5173"
        echo "🔄 Logs en tiempo real (Ctrl+C para parar):"
        echo ""
        docker run --rm -it \
            -p 5173:5173 \
            -v "$(pwd):/app" \
            -v /app/node_modules \
            --name compuoptica-dev \
            compuoptica-app
        ;;
    "logs")
        echo "📋 Viendo logs del contenedor..."
        docker logs -f compuoptica-dev
        ;;
    "shell")
        echo "🐚 Abriendo shell en el contenedor..."
        docker exec -it compuoptica-dev sh
        ;;
    "stop")
        echo "🛑 Deteniendo aplicación..."
        docker stop compuoptica-dev
        ;;
    "clean")
        echo "🧹 Limpiando contenedores e imágenes..."
        docker stop compuoptica-dev 2>/dev/null || true
        docker rm compuoptica-dev 2>/dev/null || true
        docker rmi compuoptica-app 2>/dev/null || true
        echo "✅ Limpieza completada"
        ;;
    *)
        echo "Uso: $0 {build|run|logs|shell|stop|clean}"
        echo ""
        echo "Comandos:"
        echo "  build  - Construir imagen Docker"
        echo "  run    - Ejecutar aplicación (con logs visibles)"
        echo "  logs   - Ver logs en tiempo real"
        echo "  shell  - Abrir terminal en el contenedor"
        echo "  stop   - Detener aplicación"
        echo "  clean  - Limpiar todo"
        echo ""
        echo "Ejemplo: $0 build && $0 run"
        ;;
esac