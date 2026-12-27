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
  // socket.io does not come back by itself when the server closes a socket whose token expired
  // (15 min), nor when it refuses one at the door (the computer slept past the expiry): renew the
  // session, then reconnect — at most once a minute, so a refusal for another reason cannot loop.
  let listening = true;
  let lastRenewal = 0;
  let timer: ReturnType<typeof setTimeout> | null = null;
  const renewThenConnect = () => {
    if (timer || !listening) return;
    timer = setTimeout(
      () => {
        timer = null;
        lastRenewal = Date.now();
        void api
          .renewSession(connectedWith)
          .catch(() => null)
          .then((renewed) => {
            if (!listening) return;
            if (renewed) socket.connect();
            else if (getAccessToken()) renewThenConnect(); // no network yet: again in a minute
          });
      },
      Math.max(0, lastRenewal + 60_000 - Date.now()),
    );
  };
  socket.on('disconnect', (reason) => {
    if (reason === 'io server disconnect') renewThenConnect();
  });
  socket.on('connect_error', () => {
    if (!socket.active) renewThenConnect();
  });
  socket.onAny((event: string, payload: unknown) => onEvent(event, payload));
  return () => {
    listening = false;
    if (timer) clearTimeout(timer);
    socket.off();
    socket.offAny();
    socket.disconnect();
  };
}
