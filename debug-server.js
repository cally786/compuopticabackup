// Debug WebSocket Server para logs del navegador en Docker
import WebSocket, { WebSocketServer } from 'ws';

const wss = new WebSocketServer({ 
  port: 8080,
  host: '0.0.0.0' // Importante para Docker
});

console.log('🔧 Debug Server iniciado en puerto 8080');
console.log('📡 Esperando logs del navegador...\n');

wss.on('connection', function connection(ws, req) {
  const clientIP = req.socket.remoteAddress;
  console.log(`🌐 Cliente conectado desde: ${clientIP}`);

  ws.on('message', function incoming(data) {
    try {
      const logData = JSON.parse(data);
      
      // Formato bonito para los logs del navegador
      const timestamp = new Date().toLocaleTimeString('es-CO');
      const level = logData.level || 'LOG';
      const icon = getLogIcon(level);
      
      console.log(`${icon} [${timestamp}] ${logData.message}`);
      
      // Si hay datos adicionales, mostrarlos
      if (logData.data) {
        console.log(`   📋 Datos:`, JSON.stringify(logData.data, null, 2));
      }
      
    } catch (error) {
      console.log(`📨 Log raw: ${data}`);
    }
  });

  ws.on('close', function() {
    console.log(`❌ Cliente desconectado: ${clientIP}`);
  });

  ws.on('error', function(error) {
    console.log(`🚨 Error WebSocket: ${error.message}`);
  });
});

function getLogIcon(level) {
  switch(level.toLowerCase()) {
    case 'error': return '🚨';
    case 'warn': return '⚠️';
    case 'info': return 'ℹ️';
    case 'debug': return '🔍';
    case 'performance': return '📊';
    default: return '📝';
  }
}

wss.on('error', function(error) {
  console.log(`💥 Error del servidor: ${error.message}`);
});

process.on('SIGTERM', () => {
  console.log('\n🛑 Cerrando debug server...');
  wss.close();
  process.exit(0);
});