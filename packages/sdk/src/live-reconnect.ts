/**
 * The way back of a live connection (socket.io) the server refused. socket.io does not try again by
 * itself when the server closes a socket whose access token expired (15 min, audit FE-02), nor when
 * it refuses one at the door — the computer or the phone slept past the expiry. Then: renew the
 * session, and reconnect; at most once a minute, so a socket refused for another reason cannot loop.
 *
 * The app calls `refused()` on a `disconnect` for « io server disconnect » and on a `connect_error`
 * that socket.io will not retry (`!socket.active`), and `stop()` when it leaves the room.
 */
export interface LiveReconnect {
  readonly refused: () => void;
  readonly stop: () => void;
}

const AT_MOST_EVERY_MS = 60_000;

export function liveReconnect(app: {
  /** `api.renewSession` with the token the socket presented; null when it could not be renewed. */
  readonly renew: () => Promise<string | null>;
  /** Whether someone is still signed in: a renewal that failed for the network is tried again. */
  readonly signedIn: () => boolean;
  readonly connect: () => void;
}): LiveReconnect {
  let stopped = false;
  let last = Number.NEGATIVE_INFINITY;
  let timer: ReturnType<typeof setTimeout> | null = null;

  const refused = (): void => {
    if (timer || stopped) return;
    timer = setTimeout(
      () => {
        timer = null;
        last = Date.now();
        void app
          .renew()
          .catch(() => null)
          .then((renewed) => {
            if (stopped) return;
            if (renewed) app.connect();
            else if (app.signedIn()) refused();
          });
      },
      Math.max(0, last + AT_MOST_EVERY_MS - Date.now()),
    );
  };
  return {
    refused,
    stop: () => {
      stopped = true;
      if (timer) clearTimeout(timer);
    },
  };
}
