# Sign-in module: Google, passkeys, the computer's code and sessions

For the AI agent of **another project** that wants sign-in and sessions (ADR-0053,
`docs/adr/0053-modulo-de-ingreso.md`). Read only this folder: the module knows nothing of the application it lives
in, nor of the access module.

## What it does

- **Google** by the OpenID Connect code flow, on the server (`openid-client`: PKCE, state and nonce, scopes `openid
  email profile`). Only a verified email the host authorizes gets in; the host decides who (`accounts.ofGoogle`).
- **Sessions** are 32 random bytes in the `__Host-session` cookie (HttpOnly, Secure, SameSite=Lax); the database keeps
  only their SHA-256, so they can be revoked at once. Two kinds of device: a **phone** session lasts 30 days and locks
  every day until the fingerprint is put (unlocked until the host's `dayEndOf`); a **computer** session has a browser
  cookie and lasts 7 days at most. Signing in replaces the session the browser had.
- **Fingerprint** = a passkey (WebAuthn, `@simplewebauthn/server`, user verification required). It is registered on
  the phone only, and only with a **fresh proof**: the Google sign-in of the last 10 minutes or a live confirmation.
  It unlocks the phone each day.
- **The computer's code** (no Bluetooth needed): the computer asks for a code (a public id for the QR and a secret only
  it keeps; 60 s), a phone reads it and learns which computer asked (browser and system from its
  User-Agent, the time, whether it is on the same network), approves it with the fingerprint, and the computer trades
  id + secret for its own session. **The phone needs no session:** the passkey says who it is, and it is enough while the
  host still has that account (`accounts.ofUser`); an open session alone lets no computer in. The same fingerprint
  signs the phone in (`phone`: `in`, it already was; `entered`, a new phone session set on that answer; `other`, someone
  else's session is there and stays). Reading a code binds it to no phone, and gives it more time only once. The computer waits on its own request, without a session. At most 10 live codes
  per network (IPv4, or the IPv6 /64) and 1000 in all.
- **Confirming a sensitive action** is always a fingerprint. On the phone, its own again. On a computer, which has none,
  the same code as above **with another purpose**: the computer asks for it with its session, a phone
  reads it, learns that it is to confirm (`purpose`), and approves it with a fingerprint of the same account or refuses it.
  The server confirms **the session that asked, only that one**, for 5 minutes (`isConfirmed`) and keeps how
  (`confirmed_with`: `fingerprint`, or `phone` for a computer). A code of one purpose never serves for the other, and the
  secret of one to confirm opens nothing. At most 5 live codes to confirm per account, apart from the network's cap. Never
  use Google for this: it does not ask for the account again on request (`prompt=login` and `max_age` are undocumented, `auth_time`
  comes only to verified apps that enabled it), and a test with an invented Google does not notice. Who decides that an
  action needs it is not this module: with the access module, `allow` answers 403 `confirm_needed` and the host calls
  these operations, then repeats the request.
- **Attempt limits:** after 10 failed attempts in 15 minutes from one IP the sign-in operations answer 429; only
  failures count (a shop's users share one IP). WebAuthn challenges are used once and last 5 minutes.
- **A clock that was ahead and is back** lengthens no session: one with more time left than it ever lasts, or a phone
  unlocked past the end of today, ends for good the first time it is seen (`clockToleranceMinutes` of margin, so a small correction signs nobody out).
- **How a session ends:** «sign out» deletes it and calls `onSessionEnded`; an account the host removes gets its
  sessions expired and its passkeys deleted (`endUserSessions`, in the host's transaction). A request with the cookie
  of a removed account gets 401 `account_removed`; expired, locked, unknown or missing, 401 `session_expired`.
- **Who acted, also without the session check.** Whatever reads the request once its handler ends (an audit) finds
  the session in `c.var.session`: the new one after a sign-in (`startSession`), whoever put the fingerprint
  to unlock or to approve a computer's code (one not proved: the phone's session, if any), also when it was refused. An account nobody let in leaves none. The operations themselves go by what they read, never by it.
- What lasts minutes (a challenge, a code, a confirmation, a fresh proof) never has more left than it lasts: a clock
  that was ahead when it was given, and is back, ends it; a confirmation is erased when first seen, so it does not come back when that date does.
- Attempts, challenges, codes and each account's good fingerprints live in the process's memory (`createSignin` holds
  them): one instance only.
- Past `fingerprintsPerAccount` good fingerprints of an account in `fingerprintMinutes` (to unlock, confirm, let a computer in or
  register another), one more answers 429 `too_many_attempts` and saves nothing.
- It draws no screens and sets no routes: the host mounts one route per operation and draws its own sign-in.

## Files and functions

```
shared/   plain TypeScript (valibot only): the screens may import it
  schemas.ts        deviceSchema, registrationSchema, authenticationSchema, computerCodeSchema, codeSecretSchema,
                    codeWaitSchema, approvalSchema
  types.ts          Device, GoogleResult, ComputerCode, ConfirmCode, CodePurpose, CodeComputer, CodeStep, CodeWait
  googleResult.ts   googleResult(query): how a return from Google ended
server/   kysely, hono, valibot, node:crypto, @simplewebauthn/server, openid-client; only the host's backend imports it
  tables.ts         SigninTables (Kysely types), SigninMigration
  signinSetup.ts    SigninSetup<E>, SigninAccounts, SigninLimits, SigninEnv, SignedInSession
  defaultSigninLimits.ts   30 and 7 days, 5 min confirmation, 10 min fresh proof, 60 s codes, 10 per network,
                    1000 in all, 5 to confirm per account, 10 failures in 15 min
  signinError.ts    SigninError(status, code, message)
  createSignin.ts   createSignin(setup) → Signin (below), with its own in-memory state
  hashToken.ts      hashToken(token)
  cookies.ts        the __Host- cookie names
  findSession.ts  sessionEnded.ts  sessionCheck.ts  tokenHashOf.ts  startSession.ts  signOut.ts
  endUserSessions.ts  lastPasskeyAt.ts   the sessions, bound by createSignin
  signinState.ts    SigninState: the setup and the memory createSignin binds to its operations
  attempts.ts  limitedAttempt.ts  challenges.ts   failed attempts per IP, WebAuthn challenges used once
  goodFingerprints.ts   the good ones per account; stillLasts.ts  isConfirmedNow.ts   nothing outlives its minutes
  siteOrigin.ts  phoneSession.ts  phoneOnly.ts  freshProof.ts  fingerprintCheck.ts
  fingerprintOptions.ts  saveFingerprint.ts  unlockOptions.ts  unlockSession.ts   the fingerprint, bound by createSignin
  codeEntry.ts  codeRoom.ts  computerCodes.ts  computerOf.ts  clientNetwork.ts   one live code, how many there may be,
                    all of them, the computer's browser and system, the network
  computerCodeSteps.ts  approveComputerCode.ts  enterComputer.ts  confirmCode.ts   the computer's code, to come in,
                    to connect a phone and to confirm, bound by createSignin
  google.ts         google.start, google.grant, google.verifiedEmailOf: Google's code flow (PKCE, state, nonce) for a
                    client and the parameters the caller asks; the host may use it for its own grants of that client
  googleReturn.ts  googleSignIn.ts  confirmSession.ts  confirmFingerprint.ts
                    Google to sign in, the fingerprint to confirm, bound by createSignin
  signinFixtures.ts  passkeyFixtures.ts  softAuthenticator.ts  googleFixtures.ts  computerCodeFixtures.ts  confirmCodeFixtures.ts
                    the module's own test helpers
                    (googleFixtures also runs through a host's own routes: GoogleBrowser)
client/   browser only
  passkeyCeremony.ts   createPasskey(options), signWithPasskey(options) (load @simplewebauthn/browser when used),
                       isCeremonyCancelled(error)
migrations/<yyyymmddhhmm>_signin_<what>.ts   export up(db, tableEnd): the sessions and passkeys; the session's ref
                    and confirmed_with
```

What `createSignin(setup)` returns:

| Function | What it does | Refuses with |
|---|---|---|
| `sessionCheck` | Middleware: sets `c.var.session` = `{ userId, email, device, isConfirmed, confirmation?, ref }` (`confirmation`: how and until when, only while confirmed) | 401 `session_expired`, `account_removed` |
| `findSession(c)`, `tokenHashOf(c)` | The same without refusing; the hash of this request's token | — |
| `startSession(c, { userId, device })` | A new session for an account let in (Google, the computer's code); replaces this browser's; calls `accounts.onSeen`; leaves the new one in `c.var.session` | — |
| `startGoogle(c)`, `finishGoogle(c)` | Redirect to Google (`?device=`); the return signs in; ends on `paths.signIn?google=<GoogleResult>` | 400 `invalid_device`, 503 `google_not_configured` |
| `fingerprintOptions(c)`, `saveFingerprint(c, body)` | Register the phone's passkey | 403 `phone_only`, `fresh_sign_in_needed`; 400 `fingerprint_rejected` |
| `unlockOptions(c)`, `unlockSession(c, body)` | The day's fingerprint (no session check: the phone is locked) | 401; 403 `fingerprint_rejected`; 429 |
| `confirmOptions(c, step?)`, `confirmByFingerprint(c, body)` | Confirm this session with the fingerprint; `step`, when it is for one thing only | 409 `no_fingerprint`; 403; 429 |
| `takeConfirmedStep(c)` | The `step` of this session's last confirmation, once; null: none in particular | |
| `newConfirmCode(c, step?)` | The computer's code to confirm its session, and whether the person has a fingerprint; its steps come through `waitComputerCode` | 429 |
| `approveConfirmCode(c, body)`, `refuseConfirmCode(c, code)` | The phone's side, after `readComputerCode` and `computerCodeOptions` | 409 `no_fingerprint`; 410; 403 `fingerprint_rejected`, `account_not_authorized`, `code_of_other_account`; 429 |
| `newConnectCode(c)`, `approveConnectCode(c, body)` | A computer already in asks for a code that only signs a phone in (`purpose: "connect"`); read and waited for as any code, `enterComputer` always refuses it | As `newComputerCode` and `approveComputerCode`; 403 `phone_of_other_account` |
| `newComputerCode(c)`, `waitComputerCode(c, body)`, `enterComputer(c, secret)` | The computer's side, without session | 410 `code_expired`; 429 `too_many_codes`, `too_many_attempts` |
| `readComputerCode(c, code)`, `computerCodeOptions(c, code)`, `approveComputerCode(c, body)` | The phone's side, with or without a session (its own, approving unlocks it); reading says which computer and whether the phone is signed in | 409 `no_fingerprint` (signed in, none registered); 410; 403 `fingerprint_rejected`, `account_not_authorized`; 429 |
| `signOut(c)` | Ends this session, clears the cookie, calls `onSessionEnded` | — |
| `endUserSessions(trx, userId)` | When the host removes an account | — |
| `lastPasskeyAt(db, userId)` | When the user's last passkey was registered, or null | — |

## Libraries

What the module uses beyond `kysely` (without `sql`), `hono` and `valibot` (`shared/`: `valibot` only). The host's lint
rule reads these lines:

- `server/`: `node:crypto`, `@simplewebauthn/server`, `openid-client`
- `client/`: `@simplewebauthn/browser`

## The host contract (`SigninSetup<E extends SigninEnv>`)

| Field | What the host gives |
|---|---|
| `dbOf(c)`, `clockOf(c)` | The database (with `SigninTables`) and the time |
| `elapsedMsOf(c)` | Milliseconds that really passed since any fixed moment, whatever is done to the clock (`performance.now()`): for the limit of failed attempts |
| `newId(now)` | The id of a new session's `ref` (it names the session for an audit and opens nothing) |
| `accounts.ofGoogle(c, { email, name })` | The id of the authorized, active account with that verified email, or undefined; keep the name if wanted |
| `accounts.ofUser(c, userId)` | `{ email, isRemoved }`, or undefined |
| `accounts.onSeen(c, userId, now)` | Called when someone signs in or puts the fingerprint |
| `clientIpOf(c)` | The client's IP as the host's proxy reports it |
| `dayEndOf(now)` | Until when a phone stays unlocked (the end of the local day) |
| `timeTextOf(now)` | The time the phone shows for the computer that asked |
| `googleClientOf(c)` | `{ id, secret }` of the OAuth client, read on use; undefined → 503 |
| `paths` | `{ signIn, googleCallback }`: the sign-in page and where Google comes back |
| `siteName` | The name the phone shows when registering the fingerprint |
| `onSessionEnded(c, { userId, tokenHash })` | Called on sign out (close that device's open channels) |
| `limits` | The numbers: `defaultSigninLimits`, or the host's own from a config file in its repository. They guard security: never make them editable from a screen |

## Plugging it in, step by step

1. **Path alias** `@modules` → `src/modules`. The backend imports `server/*` and `shared/*`; the screens `shared/*`
   and `client/*`.
2. **Lint rule:** `server/` imports only itself, `kysely` (no `sql`), `hono`, `valibot`, `node:crypto`,
   `@simplewebauthn/server` and `openid-client`; `shared/` only itself and `valibot`; `client/` only itself, its
   `shared/`, Preact, `@preact/signals` and `@simplewebauthn/browser` (the libraries this README lists). Never another
   module.
3. **Migrations:** the host's migrator loads `src/modules/*/migrations/*.ts` and calls `up(db, tableEnd)` (SQLite
   `` sql`strict` ``, PostgreSQL `` sql`` ``). Merge `SigninTables` into the host's database type.
4. **Setup:** one file of the host builds `SigninSetup` and exports `signin = createSignin(setup)`.
5. **Server order:** origin check (CSRF) on every non-GET, then the public routes (Google, unlock, the computer's
   code), then `signin.sessionCheck`, then the routes with session. The host's context type declares
   `session: SignedInSession` (`userId`, `email`, `device`, `isConfirmed` and `ref`, which names the session for an
   audit and opens nothing).
6. **Routes:** one per operation, validated with the schemas of `shared/schemas.ts` (400 on a bad body). With the access
   module, every route with session starts with `allow.signedIn`, and `createAllow` gets
   `userIdOf: (c) => c.var.session.userId, isConfirmedOf: (c) => c.var.session.isConfirmed`.
7. **Errors:** the host's error handler answers a `SigninError` with `c.json({ code, message }, status)`. The codes
   are stable, so the host may treat some as suspicious; the normal flow refuses often (a rejected fingerprint, an
   expired code), so none is by default.
8. **Screens:** sign in with a link to the Google start (`?device=phone|computer`); register and put the fingerprint
   with `client/passkeyCeremony.ts`; on 401 `session_expired` sign in over the screen and repeat; on 401
   `account_removed` forget what the device kept; on 403 `confirm_needed` confirm (the fingerprint on the phone; on
   a computer, draw `newConfirmCode` and wait) and repeat.
9. **Removing an account:** call `endUserSessions` in the same transaction.

## Tables

| Table | Columns | Notes |
|---|---|---|
| `session` | `token_hash` (key), `ref`, `user_id` (indexed), `device`, `expires_at`, `unlocked_until`, `created_at`, `confirmed_until`, `confirmed_with` | A computer's `unlocked_until` equals `expires_at`; `confirmed_until` null: never confirmed; `ref` (the host's id, set on start) and `confirmed_with` (`fingerprint` or `phone`) are for an audit |
| `passkey` | `id` (credential id, key), `user_id` (indexed), `public_key`, `counter`, `transports` (JSON), `created_at` | Only the public key; the fingerprint never leaves the phone |

`user_id` has no foreign key: the users table is the host's. Text and integer columns only, no raw SQL, no database
defaults.

## Tests

The module's own tests run without the host: an in-memory SQLite with only these migrations, an invented host
(accounts in a `Map`), a new `createSignin` per test, a software passkey (`softAuthenticator.ts`) through
`@simplewebauthn/server`'s real checks and Google replaced by an invented token
endpoint, which answers only what Google documents: what depends on the real one is checked by hand. The host must have:

- a sign-in test through its own server: an authorized account gets in, an unknown or removed one does not;
- a request with the cookie of a removed account answers 401 `account_removed`, also on its event channel if it has one;
- removing an account ends its sessions and passkeys in the same transaction;
- every route with session starts with its guard, and a confirmed session lasts only for that session.
