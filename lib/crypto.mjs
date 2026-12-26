// Identity, envelopes and relay authentication. See PROTOCOL.md for the exact format.
import {
  createPrivateKey, createPublicKey, createHash, createCipheriv, createDecipheriv,
  diffieHellman, generateKeyPairSync, hkdfSync, randomBytes, sign, verify,
} from 'node:crypto';

export const VERSION = 'bfp2';
/** An envelope that may wait at the relay. The kind is signed, so the relay cannot hold an ordinary message back and pass it on as a letter. */
export const LETTER = 'bfp2-letter';
export const LETTER_MS = 7 * 24 * 3600_000;
export const MAX_SKEW_MS = 5 * 60_000;
export const MAX_ENVELOPE = 1024 * 1024;

const B58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
const DID = 'did:bfp:';
const PRE = {
  edPriv: Buffer.from('302e020100300506032b657004220420', 'hex'),
  edPub: Buffer.from('302a300506032b6570032100', 'hex'),
  xPriv: Buffer.from('302e020100300506032b656e04220420', 'hex'),
  xPub: Buffer.from('302a300506032b656e032100', 'hex'),
};

export function b58encode(buf) {
  let n = BigInt('0x' + (buf.toString('hex') || '0')), out = '';
  while (n > 0n) { out = B58[Number(n % 58n)] + out; n /= 58n; }
  for (const b of buf) { if (b) break; out = '1' + out; }
  return out;
}
export function b58decode(s) {
  let n = 0n;
  for (const c of s) {
    const i = B58.indexOf(c);
    if (i < 0) throw new Error('bad base58');
    n = n * 58n + BigInt(i);
  }
  let hex = n ? n.toString(16) : '';
  if (hex.length % 2) hex = '0' + hex;
  let zeros = 0;
  while (s[zeros] === '1') zeros++;
  return Buffer.concat([Buffer.alloc(zeros), Buffer.from(hex, 'hex')]);
}

const priv = (pre, raw) => createPrivateKey({ key: Buffer.concat([pre, raw]), format: 'der', type: 'pkcs8' });
const pub = (pre, raw) => createPublicKey({ key: Buffer.concat([pre, raw]), format: 'der', type: 'spki' });
const rawPub = (key) => key.export({ format: 'der', type: 'spki' }).subarray(-32);
const b64 = (b) => Buffer.from(b).toString('base64url');

export function unb64(s, len) {
  if (typeof s !== 'string' || !/^[A-Za-z0-9_-]*$/.test(s)) throw new Error('bad base64url');
  const b = Buffer.from(s, 'base64url');
  if (len !== undefined && b.length !== len) throw new Error('bad length');
  return b;
}
export const sha = (s) => createHash('sha256').update(s).digest('hex');
export const randomId = () => randomBytes(12).toString('hex');

export function didToKey(did) {
  if (typeof did !== 'string' || !did.startsWith(DID) || did.length > 60) throw new Error('bad DID');
  const raw = b58decode(did.slice(DID.length));
  // Re-encoding must match, so one key can never appear under two DIDs.
  if (raw.length !== 32 || DID + b58encode(raw) !== did) throw new Error('bad DID');
  return pub(PRE.edPub, raw);
}

/** The 32-byte seed has the same meaning as in BMO 1.x, so an old identity.key keeps its DID. */
export function identityFromSeed(seed) {
  if (seed.length !== 32) throw new Error('identity seed must be 32 bytes');
  const signKey = priv(PRE.edPriv, seed);
  const boxKey = priv(PRE.xPriv, Buffer.from(hkdfSync('sha256', seed, '', 'bfp2 x25519 key', 32)));
  return {
    did: DID + b58encode(rawPub(createPublicKey(signKey))),
    xpub: b64(rawPub(createPublicKey(boxKey))),
    signKey, boxKey,
  };
}

const messageKey = (shared, epk, xpub) =>
  Buffer.from(hkdfSync('sha256', shared, Buffer.concat([epk, xpub]), 'bfp2 message key', 32));
const header = (e) => [e.v, e.from, e.to, e.id, e.ts, e.epk];
const NONCE = Buffer.alloc(12); // safe: every message has its own key (fresh ephemeral)

export function seal(me, to, xpub, body, now = Date.now(), v = VERSION) {
  const eph = generateKeyPairSync('x25519');
  const epkRaw = rawPub(eph.publicKey), xRaw = unb64(xpub, 32);
  const env = { v, from: me.did, to, id: randomId(), ts: now, epk: b64(epkRaw) };
  const key = messageKey(diffieHellman({ privateKey: eph.privateKey, publicKey: pub(PRE.xPub, xRaw) }), epkRaw, xRaw);
  const c = createCipheriv('chacha20-poly1305', key, NONCE, { authTagLength: 16 });
  c.setAAD(Buffer.from(JSON.stringify(header(env))));
  env.ct = b64(Buffer.concat([c.update(JSON.stringify(body), 'utf8'), c.final(), c.getAuthTag()]));
  env.sig = b64(sign(null, Buffer.from(JSON.stringify([...header(env), env.ct])), me.signKey));
  return env;
}

/** Shape, addressee, clock and signature. Throws on anything wrong. Does not decrypt. A letter may be a week old, anything else 5 minutes. */
export function verifyEnvelope(me, env, now = Date.now(), v = VERSION) {
  if (!env || typeof env !== 'object' || env.v !== v) throw new Error('bad envelope');
  if (env.to !== me.did) throw new Error('not addressed to me');
  if (typeof env.id !== 'string' || !/^[0-9a-f]{24}$/.test(env.id)) throw new Error('bad id');
  if (!Number.isSafeInteger(env.ts) || env.ts - now > MAX_SKEW_MS || now - env.ts > MAX_SKEW_MS + (v === LETTER ? LETTER_MS : 0)) throw new Error('stale message or wrong clock');
  unb64(env.epk, 32);
  unb64(env.ct);
  const data = Buffer.from(JSON.stringify([...header(env), env.ct]));
  if (!verify(null, data, didToKey(env.from), unb64(env.sig, 64))) throw new Error('bad signature');
}

export function open(me, env) {
  const epkRaw = unb64(env.epk, 32), ct = unb64(env.ct);
  if (ct.length < 16) throw new Error('short ciphertext');
  const shared = diffieHellman({ privateKey: me.boxKey, publicKey: pub(PRE.xPub, epkRaw) });
  const d = createDecipheriv('chacha20-poly1305', messageKey(shared, epkRaw, unb64(me.xpub, 32)), NONCE, { authTagLength: 16 });
  d.setAAD(Buffer.from(JSON.stringify(header(env))));
  d.setAuthTag(ct.subarray(-16));
  const body = JSON.parse(Buffer.concat([d.update(ct.subarray(0, -16)), d.final()]).toString('utf8'));
  if (!body || typeof body !== 'object' || typeof body.type !== 'string') throw new Error('bad body');
  return body;
}

const authData = (host, nonce, did, role) => Buffer.from(JSON.stringify(['bfp2-auth', host, nonce, did, role]));
export const signAuth = (me, host, nonce, role) => b64(sign(null, authData(host, nonce, me.did, role), me.signKey));
export function checkAuth(did, sig, host, nonce, role) {
  try { return verify(null, authData(host, nonce, did, role), didToKey(did), unb64(sig, 64)); } catch { return false; }
}

/** Signatures over a JSON array whose first item names its purpose, so one can never stand in for another. */
export const signJson = (me, data) => b64(sign(null, Buffer.from(JSON.stringify(data)), me.signKey));
export function checkJson(did, sig, data) {
  try { return verify(null, Buffer.from(JSON.stringify(data)), didToKey(did), unb64(sig, 64)); } catch { return false; }
}

/** "This friend may leave letters for me at the relay." Without one the relay keeps nothing, so strangers cannot fill a mailbox. */
export const makePass = (me, friend) => signJson(me, ['bfp2-mail', me.did, friend]);
export const checkPass = (pass, owner, sender) => typeof pass === 'string' && checkJson(owner, pass, ['bfp2-mail', owner, sender]);
