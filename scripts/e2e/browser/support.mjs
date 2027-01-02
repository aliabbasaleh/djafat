// FEAT-037 (F-71): what the browser journey needs besides a browser — sign-ins through the API
// (mock codes read in Redis, as the API scripts in scripts/e2e do), a TOTP code for the admin's
// step-up, and a small Redis reader with no dependency. Dev/CI only: it reads mock codes.
import { createHmac } from 'node:crypto';
import { readFileSync } from 'node:fs';
import https from 'node:https';
import net from 'node:net';
import { fileURLToPath } from 'node:url';

/**
 * FEAT-040 (F-78): the addresses the browsers use — Caddy, the production server, in Docker, in
 * HTTPS and HTTP/2 (its own test certificate) — and behind it, on other ports, the servers
 * themselves (`BACKEND`). The courier app has no server: Caddy serves its files, as in production.
 */
export const PORTS = { api: 3311, web: 3310, admin: 3312, restaurant: 3313, courier: 3314 };
export const BACKEND = { api: 3321, web: 3320, admin: 3322, restaurant: 3323 };
/** The tests' own calls (sign-ins, set-up) go straight to the API, without the test certificate. */
export const API = `http://127.0.0.1:${BACKEND.api}/v1`;
export const ORIGIN = (port) => `https://localhost:${port}`;

/** FEAT-046: Caddy's test root certificate, where `run.mjs` copies it once Caddy has made it. */
export const CADDY_CA = fileURLToPath(
  new URL('../../../.cache/e2e/caddy-root.crt', import.meta.url),
);

/**
 * FEAT-046 (SPEC-046-06): a GET through Caddy accepting only `acceptEncoding`, its certificate
 * checked, and the body as sent — still compressed, its bytes counted as they travel.
 */
export function rawGet(url, acceptEncoding) {
  return new Promise((resolve, reject) => {
    const req = https.get(
      url,
      { ca: readFileSync(CADDY_CA), headers: { 'accept-encoding': acceptEncoding } },
      (res) => {
        const chunks = [];
        res.on('data', (chunk) => chunks.push(chunk));
        res.on('error', reject);
        res.on('end', () =>
          resolve({
            status: res.statusCode ?? 0,
            encoding: res.headers['content-encoding'] ?? null,
            body: Buffer.concat(chunks),
          }),
        );
      },
    );
    req.on('error', reject);
    req.setTimeout(30_000, () => req.destroy(new Error(`no answer from ${url}`)));
  });
}

/**
 * Seeded test accounts (`apps/api/prisma/seed.ts`), except `alerts`, which `run.mjs`
 * prepares: the seed stops at `…07`.
 */
export const PHONES = {
  customer: '+23566000001',
  courier: '+23566000002',
  owner: '+23566000003',
  admin: '+23566000007',
  /**
   * FEAT-049 — the customer of the alert journey, and of that journey ONLY. Two reasons
   * it is neither a new number nor the seeded customer, both about the cash rule
   * (FEAT-015, `scoreCustomerTrust`):
   *   - a new account with no delivered order scores 40 - 15 = 25 between 22:00 and 06:00
   *     in N'Djamena, under the 30 any cash needs, so the journey failed every night —
   *     it did on 30 Dec. 2026 and 1 Jan. 2027, both times at 22:0x UTC. `run.mjs` ages
   *     this one by 30 days, which no route can do, so it scores 35 at night: first tier,
   *     cash allowed for a small order, exactly as in the day;
   *   - `PHONES.customer` would age the same way, but this journey DECLARES A DELIVERY
   *     FAILED, which `getCustomerTrustSignals` counts as a no-show against its customer
   *     (-35 points, and two of them mean no cash at all). Sharing the number would have
   *     made `order-journey`, which pays cash as `PHONES.customer`, fail later in the run.
   * `run.mjs` starts every run from a fresh account on this number, so those no-shows
   * never pile up from one run to the next on a database that is kept.
   */
  alerts: '+23566000008',
};

/** GET a Redis key (RESP over TCP), the database taken from REDIS_URL's path. */
export async function redisGet(key, url = process.env.REDIS_URL ?? 'redis://localhost:6379') {
  const u = new URL(url);
  const db = Number((u.pathname || '/0').slice(1) || '0');
  const cmd = (...args) =>
    `*${args.length}\r\n${args.map((a) => `$${Buffer.byteLength(a)}\r\n${a}\r\n`).join('')}`;
  return new Promise((resolve, reject) => {
    const socket = net.createConnection({ host: u.hostname, port: Number(u.port || 6379) });
    let buf = '';
    socket.on('error', reject);
    socket.on('data', (chunk) => {
      buf += chunk.toString('utf8');
      // Replies: +OK for AUTH/SELECT, then the bulk string (or $-1).
      const lines = buf.split('\r\n');
      const bulkAt = lines.findIndex((l) => l.startsWith('$'));
      if (bulkAt === -1) return;
      if (lines[bulkAt] === '$-1') {
        socket.end();
        resolve(null);
        return;
      }
      if (lines.length > bulkAt + 1 && lines[bulkAt + 1] !== undefined && buf.endsWith('\r\n')) {
        socket.end();
        resolve(lines[bulkAt + 1]);
      }
    });
    socket.on('connect', () => {
      let out = '';
      if (u.password) out += cmd('AUTH', decodeURIComponent(u.password));
      out += cmd('SELECT', String(db)) + cmd('GET', key);
      socket.write(out);
    });
  });
}

/** SET a Redis key for `seconds`, in the same database as `redisGet`. */
async function redisSet(key, value, seconds) {
  const u = new URL(process.env.REDIS_URL ?? 'redis://localhost:6379');
  const cmd = (...args) =>
    `*${args.length}\r\n${args.map((a) => `$${Buffer.byteLength(a)}\r\n${a}\r\n`).join('')}`;
  const commands = [
    ...(u.password ? [cmd('AUTH', decodeURIComponent(u.password))] : []),
    cmd('SELECT', (u.pathname || '/0').slice(1) || '0'),
    cmd('SET', key, value, 'EX', String(seconds)),
  ];
  return new Promise((resolve, reject) => {
    const socket = net.createConnection({ host: u.hostname, port: Number(u.port || 6379) });
    let buf = '';
    socket.on('error', reject);
    socket.on('data', (chunk) => {
      buf += chunk.toString('utf8');
      const replies = buf.split('\r\n').slice(0, -1);
      const refused = replies.find((line) => line.startsWith('-'));
      if (!refused && replies.length < commands.length) return;
      socket.end();
      if (refused) reject(new Error(`Redis SET ${key}: ${refused}`));
      else resolve();
    });
    socket.on('connect', () => socket.write(commands.join('')));
  });
}

export async function call(token, method, path, body, idempotencyKey) {
  const headers = {};
  if (token) headers.authorization = `Bearer ${token}`;
  if (body !== undefined) headers['content-type'] = 'application/json';
  if (idempotencyKey) headers['idempotency-key'] = idempotencyKey;
  const res = await fetch(API + path, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok)
    throw new Error(`${method} ${path} → ${res.status} ${JSON.stringify(data?.error ?? data)}`);
  return data;
}

/** A session through the API: SMS code requested, read from the mock's Redis key, verified. */
export async function signIn(phone) {
  await call(null, 'POST', '/auth/otp/request', { phone, purpose: 'login' });
  const raw = await redisGet(`otp:mock:${phone}`);
  if (!raw) throw new Error(`no mock code for ${phone} — is SMS_PROVIDER=mock?`);
  const code = raw.startsWith('{') ? JSON.parse(raw).code : raw;
  return call(null, 'POST', '/auth/otp/verify', { phone, code, purpose: 'login' });
}

/**
 * FEAT-048, FEAT-049: a demo account's session, shared by the files that only call the API with it
 * or open its pages for a moment. With the files that open their own, a code each would make four
 * in a whole run: one more than a number may ask for in 10 minutes (`otp_rate_limit_per_phone`, left
 * as in production). Kept in the bench's throwaway Redis under this run's process: Playwright starts
 * a new worker after a failed test, and a session kept in the worker would be asked again (seen on
 * PR #87: one failure refused the next file's code, 429). It expires after 10 minutes, before its
 * 15-minute access token ends.
 */
async function sharedSignIn(phone, name) {
  const key = `e2e:${name}-session:${process.ppid}`;
  const kept = await redisGet(key);
  if (kept) return JSON.parse(kept);
  const session = await signIn(phone);
  await redisSet(key, JSON.stringify(session), 10 * 60);
  return session;
}

/** The demo owner: `admin-alerts`, `restaurant-pages`, `site-pages` (the two order files open their own). */
export const ownerSignIn = () => sharedSignIn(PHONES.owner, 'owner');
/** The demo courier: `admin-alerts`, `order-tracking` (`courier-app` and `order-journey` open their own). */
export const courierSignIn = () => sharedSignIn(PHONES.courier, 'courier');

/** RFC 6238 TOTP (SHA-1, 6 digits, 30 s), from a base32 secret, as an authenticator app does. */
export function totp(secretBase32, timeMs = Date.now()) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let bits = '';
  for (const ch of secretBase32.replace(/=+$/, '').toUpperCase()) {
    const v = alphabet.indexOf(ch);
    if (v >= 0) bits += v.toString(2).padStart(5, '0');
  }
  const bytes = Buffer.from(bits.match(/.{8}/g).map((b) => parseInt(b, 2)));
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(timeMs / 30000)));
  const h = createHmac('sha1', bytes).update(counter).digest();
  const o = h[h.length - 1] & 0xf;
  const n = ((h[o] & 0x7f) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3];
  return String(n % 1_000_000).padStart(6, '0');
}

/** The localStorage keys each app keeps its session under (each app's `lib/auth-storage.ts`). */
export const STORAGE_PREFIX = {
  web: 'djafat.auth.',
  admin: 'djafat.admin.',
  restaurant: 'djafat.restaurant.',
  courier: 'djafat_courier_',
};

/** A browser context already signed in, the session written before any page script runs. */
export async function signedInContext(browser, app, session, options = {}) {
  const context = await browser.newContext({ baseURL: ORIGIN(PORTS[app]), ...options });
  const p = STORAGE_PREFIX[app];
  await context.addInitScript(
    ([prefix, access, refresh, user]) => {
      if (window.localStorage.getItem(prefix + 'access')) return;
      window.localStorage.setItem(prefix + 'access', access);
      window.localStorage.setItem(prefix + 'refresh', refresh);
      window.localStorage.setItem(prefix + 'user', user);
    },
    [p, session.access, session.refresh, JSON.stringify(session.user)],
  );
  return context;
}

/**
 * FEAT-046: the last code the mock e-mail provider "sent" to `email` (the sign-up's, a new
 * device's, an address's to confirm), read in Redis as `signIn` reads the SMS ones.
 */
export async function emailCode(email) {
  const raw = await redisGet(`otp:mock:email:${email}`);
  if (!raw) throw new Error(`no mock e-mail code for ${email} — is EMAIL_PROVIDER=mock?`);
  return raw.startsWith('{') ? JSON.parse(raw).code : raw;
}

let identities = 0;
/**
 * FEAT-046: a phone number and an address no account has, new at each run and at each call — a
 * Chad mobile number (`+235 66 9…`, away from the seed's `+235 66 00 00 0x`) and a reserved
 * domain (RFC 2606: nothing is ever sent there, even by mistake).
 */
export function newIdentity(tag) {
  identities += 1;
  const digits = String((Date.now() + identities * 7919) % 100_000).padStart(5, '0');
  return {
    phone: `+235669${digits}`,
    typedPhone: `66 9${digits.slice(0, 1)} ${digits.slice(1, 3)} ${digits.slice(3)}`,
    email: `livreur.${tag}.${Date.now().toString(36)}${identities}@example.com`,
  };
}

/** FEAT-046: an account made through the routes — the sign-up, then its e-mail code. */
export async function registerAccount(fields) {
  const { registrationId } = await call(null, 'POST', '/auth/register', fields);
  return call(null, 'POST', '/auth/register/verify', {
    registrationId,
    code: await emailCode(fields.email),
  });
}

/** SPEC-046-07: the seven widths of R-25, each with a height of its kind of screen. */
export const SEVEN_WIDTHS = [
  { width: 320, height: 640 },
  { width: 360, height: 780 },
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1366, height: 900 },
  { width: 1920, height: 1080 },
];

/**
 * FEAT-046 (SPEC-046-07 R1): what sticks out of the screen on show — every text, button, link
 * and field stays inside the window (a pixel of slack), no text is wider than its own box, and
 * the page does not scroll sideways. Left out: images (a photo its pane crops on purpose),
 * whatever is hidden (`aria-hidden`, the screens behind the one on show), and a text cut on
 * purpose with « … » (`text-overflow: ellipsis`, `-webkit-line-clamp`; FEAT-046-Q22). One line per
 * offender; empty when the screen fits.
 *
 * FEAT-047 (SPEC-047-07 R1): `{ scrollingFrames: true }` for the consoles — what lies in a box that
 * scrolls sideways on purpose (a rule or the element's own style says `overflow-x: auto` or
 * `scroll`: the tables, the tabs' row) may pass the window's edge, the box being scrolled; the box
 * itself must fit in the window. Declared, not computed: a window that only scrolls downwards (the
 * kit's Modal, `overflow-y: auto`) computes `overflow-x: auto` too, and must stay measured. Without
 * the option (the site, the courier app) nothing changes. Left out too, with or without it: the
 * words only screen readers read (the kit's `visuallyHiddenStyle`, placed out of the flow and
 * clipped to nothing — « , indicatif +235 », a rule's « : à faire »), which are not on show.
 */
export function overflowing(page, { scrollingFrames = false } = {}) {
  return page.evaluate((withFrames) => {
    const width = document.documentElement.clientWidth;
    const found = [];
    if (document.documentElement.scrollWidth > width + 1) {
      found.push(
        `la page défile de côté : ${document.documentElement.scrollWidth} px pour ${width} px`,
      );
    }
    const name = (el) =>
      (el.getAttribute('aria-label') || el.textContent || el.tagName)
        .trim()
        .replace(/\s+/g, ' ')
        .slice(0, 60);
    const cutOnPurpose = (el) => {
      for (let node = el; node && node !== document.body; node = node.parentElement) {
        const style = getComputedStyle(node);
        if (style.textOverflow === 'ellipsis') return true;
        const clamp = style.webkitLineClamp || style.getPropertyValue('-webkit-line-clamp');
        if (clamp && clamp !== 'none') return true;
      }
      return false;
    };
    const readOutOnly = (el) => {
      for (let node = el; node && node !== document.body; node = node.parentElement) {
        const style = getComputedStyle(node);
        if (style.position === 'absolute' && style.clip.replace(/\s|px/g, '') === 'rect(0,0,0,0)')
          return true;
        if (style.clipPath === 'inset(50%)') return true;
      }
      return false;
    };
    const SIDEWAYS = new Set(['auto', 'scroll']);
    const declaresSideways = (rules, node) => {
      for (const rule of rules) {
        if (rule instanceof CSSMediaRule && !window.matchMedia(rule.media.mediaText).matches)
          continue;
        if (rule instanceof CSSStyleRule) {
          let matches = false;
          try {
            matches = node.matches(rule.selectorText);
          } catch {
            // A selector `matches` cannot take (a pseudo-element): not this node's.
          }
          if (matches && SIDEWAYS.has(rule.style.overflowX)) return true;
        }
        if (rule.cssRules && declaresSideways(rule.cssRules, node)) return true;
      }
      return false;
    };
    const scrollsSideways = (node) => {
      if (!SIDEWAYS.has(getComputedStyle(node).overflowX)) return false;
      if (SIDEWAYS.has(node.style.overflowX)) return true;
      for (const sheet of document.styleSheets) {
        let rules;
        try {
          rules = sheet.cssRules;
        } catch {
          continue; // another origin's sheet: not readable, and not the console's
        }
        if (declaresSideways(rules, node)) return true;
      }
      return false;
    };
    const known = new Map();
    const frameOf = (el) => {
      if (!withFrames) return null;
      for (let node = el.parentElement; node && node !== document.body; node = node.parentElement) {
        if (!known.has(node)) known.set(node, scrollsSideways(node));
        if (known.get(node)) return node;
      }
      return null;
    };
    const frames = new Set();
    const CONTROLS =
      'button, a, input, textarea, select, [role="button"], [role="link"], [role="switch"], [role="checkbox"], [role="radio"], [role="tab"]';
    for (const el of document.body.querySelectorAll('*')) {
      if (el.closest('[aria-hidden="true"], svg, img, [role="img"]')) continue;
      const ownText = [...el.childNodes].some(
        (n) => n.nodeType === Node.TEXT_NODE && n.textContent.trim() !== '',
      );
      if (!ownText && !el.matches(CONTROLS)) continue;
      if (!el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue;
      if (readOutOnly(el)) continue;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      const frame = frameOf(el);
      if (frame) frames.add(frame);
      if (!frame && (rect.left < -1 || rect.right > width + 1)) {
        found.push(
          `« ${name(el)} » sort de la fenêtre : ${Math.round(rect.left)} à ${Math.round(rect.right)} px pour ${width} px`,
        );
        continue;
      }
      const inline = getComputedStyle(el).display === 'inline';
      const field = el.matches('input, textarea, select');
      if (
        ownText &&
        !inline &&
        !field &&
        el.scrollWidth > el.clientWidth + 1 &&
        !cutOnPurpose(el)
      ) {
        found.push(
          `« ${name(el)} » plus large que sa boîte : ${el.scrollWidth} px dans ${el.clientWidth} px`,
        );
      }
    }
    // SPEC-047-07 R1: the boxes that scroll sideways must fit in the window (the outermost ones).
    for (const frame of frames) {
      if (frameOf(frame)) continue;
      const rect = frame.getBoundingClientRect();
      if (rect.left < -1 || rect.right > width + 1) {
        found.push(
          `la boîte qui défile « ${name(frame)} » sort de la fenêtre : ${Math.round(rect.left)} à ${Math.round(rect.right)} px pour ${width} px`,
        );
      }
    }
    return found;
  }, scrollingFrames);
}

/**
 * FEAT-047 (SPEC-047-07 R3, R4): the console's screen on show measured at the seven widths, the
 * window resized in place — the page, its step and what is typed stay — then set back to `back`.
 * `ready(size)` waits at each width until the screen is ready, and fails the test saying so when it
 * never is. The measure is R1's, the boxes that scroll sideways allowed. One line per offender, the
 * screen and the width first.
 */
export async function measureInPlace(page, where, ready, back) {
  const found = [];
  for (const size of SEVEN_WIDTHS) {
    await page.setViewportSize(size);
    // The layout follows the width (a media query, a list that becomes cards): let it settle.
    await page.waitForTimeout(400);
    await ready(size);
    for (const line of await overflowing(page, { scrollingFrames: true })) {
      found.push(`${where} à ${size.width} px : ${line}`);
    }
  }
  await page.setViewportSize(back);
  return found;
}
