# Offline Security (production design)

> **0.17.0:** consolidated into `docs/production/OFFLINE_SYNC_SPECIFICATION.md` for the selected stack; this file remains valid as rationale, and the 0.17.0 document wins on details.

| Control | Design |
|---|---|
| Encrypted local database | SQLCipher AES-256 for the whole DB file |
| Secure key storage | random 256-bit key in iOS Keychain / Android Keystore; never in the app bundle or prefs |
| Device binding | first sign-in registers `device_id` + public key; operations are signed by the device key; server rejects unknown/revoked devices |
| Offline session expiration | sign-in grants an offline session valid **7 days** (D78, proposal); after expiry sensitive operations are blocked until an online re-check; a warning starts at 24 h without sync |
| Scoped data caching | only the user's scope (classes, own wallet); no church-wide data on any phone |
| Permission snapshot | signed snapshot of the user's permissions stored with its version; UI uses it offline; every operation carries the snapshot version |
| Server-side reauthorization | every pushed operation is re-checked against current permissions and account status; suspended authors → rejected (prototype O11) |
| Data isolation | per-user database file; switching user = separate DB; no cross-church data |
| Audit logging | local audit lines travel with operations; the server keeps the authoritative audit |
| QR signature verification | member QR = HMAC/Ed25519-signed token with time window, verifiable offline with the class's public key; rotation every window; offline scans verify signature and window locally |
| Replay protection | QR tokens have short windows and nonces; server rejects a token reused for the same session; `op_id` uniqueness prevents replayed operations |
| Secure logout | delete DB file + key, revoke device session on next contact |
| Cache expiration | see `LOCAL_DATABASE_DESIGN.md` retention |
| Lost / stolen phone | admin revokes the device; on next sync the device wipes; data on the phone stays encrypted |

Prototype note: fictional data only; none of these controls is implemented in the browser prototype.
