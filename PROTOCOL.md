# BFP 2 protocol

Base64url has no padding. JSON arrays that are signed or authenticated use UTF-8 and no spaces, as `JSON.stringify` writes them.

## Identity

A 32-byte seed. `DID = "did:bfp:" + base58btc(Ed25519 public key of the seed)`, the same as BMO 1.x and 2.x.
The X25519 encryption key is `HKDF-SHA256(seed, salt="", info="bfp2 x25519 key", 32)`.

## Envelope

`{ v:"bfp2", from, to, id, ts, epk, ct, sig }`

- `id`: 12 random bytes, hex. `ts`: milliseconds since 1970. `epk`: fresh X25519 public key for each message.
- `key = HKDF-SHA256(X25519(ephemeral, recipient), salt = epk || recipient key, info = "bfp2 message key", 32)`
- `H = ["bfp2", from, to, id, ts, epk]`
- `ct = ChaCha20-Poly1305(key, nonce = 12 zero bytes, AAD = JSON(H), body)` with the 16-byte tag at the end. A zero nonce is safe because each key is used once.
- `sig = Ed25519(JSON([...H, ct]))`

A receiver checks, in order: `to`, format, clock (±5 minutes), signature, friendship, that `(from, id)` is new (kept on disk), then decrypts. Anything that fails is dropped without an answer.

## Relay (WebSocket, JSON text frames)

1. Relay: `{t:"challenge", nonce}`
2. Client: `{t:"auth", did, role:"listen"|"client", sig}` where `sig = Ed25519(JSON(["bfp2-auth", host, nonce, did, role]))` and `host` is the Host header the client used. A proxy in front must keep that header.
3. Relay: `{t:"ready"}`
4. Client: `{t:"send", env, toConn?}`. `env.from` must be the authenticated DID. Without `toConn` it goes to the listener of `env.to`.
5. Relay: `{t:"msg", fromConn, env}` to the target, or `{t:"undelivered", id}` to the sender.

One listener per DID; a newer one replaces the older (close code 4001).

## Bodies

Answers carry `re`, the envelope id they answer.

| Body | Answer |
| --- | --- |
| `pair {secret, xpub, name}` | `paired {name, level}` |
| `ping` | `pong {name, level, auto, agents}` |
| `ask {task, text, hop, agent?}` | `accepted {auto}`, later `state {task, status, text}` |
| `result {task}` | `state {status, text}`, and a later `state` if unfinished |
| any | `error {text}` |

`status` is `inbox`, `queued`, `running`, `done` or `failed`. `hop` counts chained agents; more than 3 is refused.

An invite is `"bfp2-invite:" + base64url(JSON {d: DID, x: X25519 key, r: relay, s: 24-byte secret, e: expiry, n: name})`. The inviter stores only a hash of the secret and deletes it on first use.

## What it protects against, and what it does not

| Threat | Result |
| --- | --- |
| Relay owner reads, changes, forges or repeats messages | prevented |
| Relay owner sees who talks to whom, when and how much, or blocks it | **possible** |
| Stranger sends you work | dropped |
| Someone steals an unused invite code | **they can pair** until it expires; check `bfp friends` |
| Someone steals `~/.bfp/identity.key` | **they are you**, and can read recorded messages sent to you (no forward secrecy for the recipient key) |
| A friend's text tries to trick your agent (prompt injection) | limited by the level and folder, **not prevented** |
| A friend's agent lies | not detected |
