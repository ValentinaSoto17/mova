/**
 * Tiempo real para las pantallas: cuando el servidor avisa que cambió algo
 * (por ejemplo, un ejercicio nuevo), se ejecuta la función para volver a pedir los datos.
 * Uso: useTiempoReal(['ejercicios'], () => reload('poll'));
 */
import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import type { Socket } from 'socket.io-client';
import { conectarTiempoReal } from '../realtime/socket';

export function useTiempoReal(eventos: string[], alCambiar: () => void) {
  // Guardamos la última función sin volver a conectar cada vez que la pantalla se redibuja
  const cb = useRef(alCambiar);
  cb.current = alCambiar;
  const clave = eventos.join('|');

  useEffect(() => {
    const lista = clave.split('|');
    let activo = true;
    let sock: Socket | null = null;
    const handler = () => cb.current();
    const appState = { current: AppState.currentState };
    const stateSubscription = AppState.addEventListener('change', (nextState) => {
      const estabaInactiva = appState.current !== 'active';
      appState.current = nextState;
      if (estabaInactiva && nextState === 'active') handler();
    });
    conectarTiempoReal().then((s) => {
      if (!activo || !s) return;
      sock = s;
      lista.forEach((e) => s.on(e, handler));
      // Al reconectarse, se vuelve a pedir la información por si hubo cambios sin conexión
      s.on('connect', handler);
    });
    return () => {
      activo = false;
      stateSubscription.remove();
      if (sock) {
        lista.forEach((e) => sock!.off(e, handler));
        sock.off('connect', handler);
      }
    };
  }, [clave]);
}