#!/bin/bash
# Script ULTRATHINK para logs máximos con Docker

echo "🔥 COMPUÓPTICA LOGS EXTREMOS - ULTRATHINK"
echo "=========================================="

case "$1" in
    "dev-max")
        echo "🚀 Iniciando desarrollo con LOGS MÁXIMOS..."
        echo "📡 App: http://localhost:5173"
        echo "📊 Logs Web UI: http://localhost:9999"
        echo ""
        docker-compose -f docker-compose.dev.yml up --build
        ;;
    "dev-simple")
        echo "🎯 Modo desarrollo con logs básicos pero visibles..."
        docker build -f Dockerfile.dev -t compuoptica-dev . && \
        docker run --rm -it \
            -p 5173:5173 \
            -v "$(pwd):/app" \
            -v "$(pwd)/logs:/app/logs" \
            -v /app/node_modules \
            --name compuoptica-dev \
            compuoptica-dev
        ;;
    "logs-live")
        echo "📋 Logs en TIEMPO REAL con colores:"
        docker-compose -f docker-compose.dev.yml logs -f --tail=100
        ;;
    "logs-errors")
        echo "❌ Solo ERRORES:"
        docker-compose -f docker-compose.dev.yml logs | grep -i "error\|fail\|exception"
        ;;
    "logs-app")
        echo "📱 Logs de la APLICACIÓN:"
        docker exec -it compuoptica-dev tail -f /app/logs/app.log
        ;;
    "logs-system")
        echo "🖥️  Logs del SISTEMA:"
        docker exec -it compuoptica-dev tail -f /app/logs/system.log
        ;;
    "logs-network")
        echo "🌐 Logs de RED:"
        docker exec -it compuoptica-dev tail -f /app/logs/network.log
        ;;
    "stats")
        echo "📊 ESTADÍSTICAS en tiempo real:"
        docker stats compuoptica-dev
        ;;
    "shell")
        echo "🐚 Shell DENTRO del contenedor:"
        docker exec -it compuoptica-dev sh
        ;;
    "inspect")
        echo "🔍 INFORMACIÓN completa del contenedor:"
        docker inspect compuoptica-dev | jq '.[0].State, .[0].NetworkSettings.Ports'
        ;;
    "web-logs")
        echo "🌐 Interfaz WEB de logs disponible en:"
        echo "   http://localhost:9999"
        echo ""
        echo "Características:"
        echo "✅ Logs en tiempo real"
        echo "✅ Múltiples contenedores"
        echo "✅ Búsqueda y filtros"
        echo "✅ Descarga de logs"
        ;;
    "stop")
        echo "🛑 Deteniendo TODOS los contenedores..."
        docker-compose -f docker-compose.dev.yml down
        ;;
    "clean")
        echo "🧹 LIMPIEZA completa..."
        docker-compose -f docker-compose.dev.yml down -v --rmi all
        docker system prune -f
        echo "✅ Limpieza completada"
        ;;
    *)
        echo "🔥 COMANDOS DISPONIBLES:"
        echo ""
        echo "DESARROLLO:"
        echo "  dev-max     - Logs EXTREMOS + Web UI (recomendado)"
        echo "  dev-simple  - Logs básicos pero completos"
        echo ""
        echo "LOGS EN VIVO:"
        echo "  logs-live   - Todos los logs en tiempo real"
        echo "  logs-errors - Solo errores"
        echo "  logs-app    - Logs de la aplicación React"
        echo "  logs-system - Logs del sistema (CPU, memoria)"
        echo "  logs-network- Logs de red"
        echo "  web-logs    - Interfaz web para logs"
        echo ""
        echo "MONITOREO:"
        echo "  stats       - Estadísticas en tiempo real"
        echo "  inspect     - Información del contenedor"
        echo "  shell       - Terminal dentro del contenedor"
        echo ""
        echo "CONTROL:"
        echo "  stop        - Detener todo"
        echo "  clean       - Limpiar todo"
        echo ""
        echo "🚀 RECOMENDADO: $0 dev-max"
        echo "📊 LOGS WEB UI: $0 web-logs"
        ;;
esac