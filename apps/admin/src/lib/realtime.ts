import { liveReconnect } from '@djafat/sdk';
import { io } from 'socket.io-client';
import { api, apiBaseUrl } from './api';
import { getAccessToken } from './auth-storage';

/**
 * FEAT-049 (SPEC-049-02 R1): listens to one room of the server's real time (`/rt`, at the root of
 * the API) and gives each event to `onEvent`. The connection is that of `apps/restaurant`'s
 * `lib/realtime.ts`, without React; the server decides who may join the room. Returns the way to stop.
 */
export function listenToRoom(
  room: string,
  onEvent: (event: string, payload: unknown) => void,
): () => void {
  // FE-02: the token is read at every (re)connection, so a renewed one is used.
  let connectedWith: string | null = null;
  const socket = io(`${apiBaseUrl.replace(/\/v\d+\/?$/, '')}/rt`, {
    auth: (cb) => {
      connectedWith = getAccessToken();
      cb({ token: connectedWith });
    },
    transports: ['websocket'],
    reconnectionDelay: 1_000,
    reconnectionDelayMax: 10_000,
  });
  socket.on('connect', () => socket.emit('subscribe', { room }));
  // The server closed the socket, or refused it at the door: the session is renewed first.
  const back = liveReconnect({
    renew: () => api.renewSession(connectedWith),
    signedIn: () => getAccessToken() !== null,
    connect: () => socket.connect(),
  });
  socket.on('disconnect', (reason) => {
    if (reason === 'io server disconnect') back.refused();
  });
  socket.on('connect_error', () => {
    if (!socket.active) back.refused();
  });
  socket.onAny((event: string, payload: unknown) => onEvent(event, payload));
  return () => {
    back.stop();
    socket.off();
    socket.offAny();
    socket.disconnect();
  };
}
