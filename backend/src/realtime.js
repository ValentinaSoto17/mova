/**
 * Tiempo real (Socket.IO): avisa a las pantallas abiertas cuando cambian ejercicios,
 * préstamos o cuotas, para que se actualicen al instante. Solo se conectan usuarios con sesión iniciada.
 * El aviso no lleva datos personales: la app vuelve a pedir la información con sus permisos habituales.
 */
const jwt = require('jsonwebtoken');
const { Server } = require('socket.io');
const env = require('./config/env');

let io = null;

/** Prende el canal de tiempo real sobre el mismo servidor HTTP que la API. */
function init(httpServer) {
  io = new Server(httpServer, {
    cors: {
      origin: env.corsOrigin === '*' ? true : env.corsOrigin.split(',').map((s) => s.trim()),
      methods: ['GET', 'POST'],
    },
  });
  // Solo entra quien tenga un token de sesión válido
  io.use((socket, next) => {
    try {
      socket.data.user = jwt.verify(socket.handshake.auth && socket.handshake.auth.token, env.jwt.accessSecret);
      next();
    } catch (e) {
      next(new Error('Sesión no válida'));
    }
  });
  console.log('[TIEMPO REAL] Canal activo');
}

/** Avisa a todos los conectados que algo cambió (por ejemplo, 'ejercicios'). */
function emit(evento) {
  if (io) io.emit(evento);
}

module.exports = { init, emit };