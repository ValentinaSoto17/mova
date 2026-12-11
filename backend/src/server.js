/**
 * Punto de arranque del servidor (lo que ejecuta "npm start").
 * Prueba la conexión a la base de datos, prende la API y programa las tareas diarias.
 */
const http = require('http');
const app = require('./app');
const realtime = require('./realtime');
const env = require('./config/env');
const { pool } = require('./config/db');
const scheduler = require('./jobs/scheduler');

/** Prueba la base, prende la API y programa las tareas diarias. */
async function start() {
  try {
    await pool.query('SELECT 1');
    console.log(`[DB] Conectado a MySQL en ${env.db.url ? 'DATABASE_URL' : `${env.db.host}:${env.db.port}`} (SSL: ${env.db.ssl ? 'sí' : 'no'})`);
  } catch (err) {
    console.error('[DB] No se pudo conectar:', err.message);
    console.error('     Revisá las variables DB_* del archivo .env');
  }
  const server = http.createServer(app);
  realtime.init(server);
  server.listen(env.port, () => console.log(`[API] MOVA escuchando en http://localhost:${env.port} (solo POST)`));
  scheduler.start();
}

start();