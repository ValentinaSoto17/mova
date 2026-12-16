/**
 * Conexión de tiempo real con el servidor (Socket.IO).
 * Se abre una sola vez y la comparten todas las pantallas. Solo se conecta quien tiene sesión iniciada.
 */
import { io, Socket } from 'socket.io-client';
import { API_URL, refreshAccess, tokens } from '../api/client';

let socket: Socket | null = null;
let conectando: Promise<Socket | null> | null = null;
let generation = 0;

/** Dirección del servidor sin el "/api" del final (Socket.IO usa su propio camino). */
const ORIGEN = API_URL.replace(/\/api\/?$/, '');

/** Devuelve la conexión compartida, creándola si hace falta. Sin sesión devuelve null. */
export function conectarTiempoReal(): Promise<Socket | null> {
  if (socket) return Promise.resolve(socket);
  if (!conectando) {
    const intento = generation;
    const nuevaConexion = (async () => {
      const { accessToken } = await tokens.load();
      if (!accessToken || intento !== generation) return null;
      const s = io(ORIGEN, { auth: { token: accessToken }, transports: ['websocket'], reconnection: true, reconnectionDelay: 2000 });
      if (intento !== generation) {
        s.disconnect();
        return null;
      }
      // Si el token venció, se pide uno nuevo y se vuelve a conectar
      s.on('connect_error', async () => {
        try {
          await refreshAccess();
          if (intento !== generation) {
            s.disconnect();
            return;
          }
          const { accessToken: nuevo } = await tokens.load();
          if (intento !== generation) {
            s.disconnect();
            return;
          }
          s.auth = { token: nuevo };
          s.connect();
        } catch (e) {
          /* sin sesión válida: no se conecta */
        }
      });
      socket = s;
      return s;
    })();
    conectando = nuevaConexion;
    void nuevaConexion.then(
      () => {
        if (conectando === nuevaConexion) conectando = null;
      },
      () => {
        if (conectando === nuevaConexion) conectando = null;
      }
    );
  }
  return conectando;
}

export function desconectarTiempoReal() {
  generation += 1;
  socket?.disconnect();
  socket = null;
  conectando = null;
}