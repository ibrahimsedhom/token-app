# TOKEN Live — Production Real-Time Architecture (design only)

> **0.17.0:** consolidated into `docs/production/OFFLINE_SYNC_SPECIFICATION.md` and `docs/production/PRODUCTION_ARCHITECTURE.md` §7 (three TOKEN Live modes) for the selected stack; this file remains valid as rationale, and the 0.17.0 document wins on details.

Status: **design document for the production build. Nothing here is implemented in the prototype**, and no backend or Flutter work was started (0.16.0 delivery rule). In the prototype every "device" is a tab or account on the same browser: the room, the clock and the scores live in Local Storage, and the split view (`c-live-split`) is a same-device simulation.

## 1. Goals
- One authoritative state per room, the same for every participant, host and projector.
- Fair timing: the server decides when a question opens and closes and when an answer arrived.
- No answer, correct option or score reaches a client before the server allows it.
- Survives flaky church Wi-Fi and mobile data (reconnect, resume, late join) without double answers or double rewards.
- Rewards (TOKEN) are written once, by the ledger service, after the result is reviewed and published — never by a client.

## 2. Components
| Component | Responsibility |
|---|---|
| **Room service** (stateless workers behind a load balancer) | WebSocket endpoint, room state machine, timers, answer intake, scoring, broadcast |
| **Redis** | hot room state (`room:{id}`), presence sets, per-question answer hashes, pub/sub fan-out between workers, distributed timer locks |
| **PostgreSQL** | competitions, questions (with model answers), rooms, joins, answers, results, audit/event log, TOKEN ledger |
| **API service** (REST) | create/edit/schedule competitions, review, publish results, eligibility, reports — same authorization engine as the rest of TOKEN |
| **Ledger service** | the only writer of TOKEN transactions; idempotent by `(competitionId, memberId, kind)` |
| **Projector client** | read-only subscriber (no answer or admin channel) |
| **Flutter app** | participant and host clients |

Transport: **WebSocket** (Socket.IO is acceptable for its reconnection and room helpers; plain WS with a small protocol is preferred for Flutter). TLS only. One socket per device; rooms are server-side channels.

## 3. Room state machine (server-owned)
`draft → review → approved → scheduled → waiting → countdown → question(i) → closed(i) → reveal(i) → transition → … → finished → published → archived`
Side states: `paused` (from countdown/question/reveal; timers frozen), `cancelled` (from any pre-finished state, with reason). Transitions are commands checked against the state and the caller's permission; every transition is an event in the log.

| Command | Who | Allowed from |
|---|---|---|
| openWaiting | host (`comp.host`) or schedule | scheduled |
| start | host / schedule (auto mode at `startAt`) | waiting |
| next / skip | host (host mode) / timer (auto) | reveal, question |
| pause / resume | host | countdown, question, reveal / paused |
| finish (early needs reason) | host | any running state |
| invalidate question / regrade | `comp.results` | finished (before publish) |
| publish results / winners | `comp.results` / `comp.winners.publish` | finished / published |

## 4. Server-authoritative clock and scoring
- The server stamps `t0`, each `opensAt(i)` and `closesAt(i)`; clients receive them with the server time and compute an offset (NTP-style ping, median of 5 samples) only to **display** the countdown.
- An answer is accepted only if the server receive time is `< closesAt(i) + grace` (grace ≈ 300 ms for network jitter, configurable). Response time = server receive − `opensAt(i)` (minus measured one-way latency cap).
- Scoring runs on the server with the competition's frozen scoring mode (accuracy+speed, accuracy only, …); ties follow the existing rule (correct count, then total time, then shared place).
- Model answers stay in PostgreSQL; the correct option ids are sent **only in the `reveal` event**, after close.

## 5. Protocol (events)
Client → server: `hello {token, roomCode|competitionId, deviceId, lastSeq}`, `ready {on}`, `answer {idx, choice, clientAnswerId}`, `ping`, host: `cmd {name, args, cmdId}`.
Server → client: `welcome {state, serverTime, seq}`, `state {…, seq}` (full snapshot, small), `presence {count, ready, names per privacy}`, `question {idx, text, options(no correct), opensAt, closesAt}`, `ack {clientAnswerId, accepted, reason}`, `closed {idx}`, `reveal {idx, correct, distribution, you}`, `results {…per privacy}`, `kicked {reason}`, `error {code}`.
Every server message carries a monotonically increasing `seq` per room.

## 6. Presence, heartbeat, reconnection, recovery
- Heartbeat every 10 s; offline after 25 s without a heartbeat (presence shows «من غير اتصال» to the host only).
- Reconnect with exponential backoff (0.5 s → 8 s, jitter). On `hello` with `lastSeq`, the server sends a fresh `state` snapshot (cheaper and safer than replaying events) plus the participant's own answers.
- A participant who reconnects during a question can still answer if the question is open; a closed question is not reopened.
- Host disconnected: auto-mode rooms continue; host-mode rooms pause automatically after 30 s and resume when any co-host with `comp.host` reconnects; the projector shows «المضيف بيرجع» meanwhile.
- Worker failover: room state is in Redis; timers are re-armed from `opensAt/closesAt` by the worker that takes the room lock.

## 7. Duplicate answers and idempotency
- Unique constraint `(roomId, idx, memberId)` on answers; the first accepted answer wins (single-choice). Multi-select is submitted once with all choices.
- `clientAnswerId` makes retries idempotent: the same id returns the same `ack`.
- Host commands carry `cmdId` and are idempotent (double-tap on «السؤال التالي» moves once).
- Ledger writes are idempotent by `(competitionId, memberId, kind)`; regrading creates a reversing entry plus a new one (existing TOKEN rule), never edits.

## 8. Anti-cheating
- No correct answers or explanations before close (already enforced in the prototype's UI; enforced by the server in production).
- Option order may be shuffled per participant (existing `shuffleFor`); the server maps back.
- Answer rate limit (1 per question; ≤ 5 messages/s per socket).
- Room code only locates the room; joining requires a signed-in account and eligibility (family/class/service, not removed, room not locked/full).
- One active device per member per room (a second device takes over and the first is told).
- Simulated participants exist only in the prototype; production has none, and they never receive TOKEN.

## 9. Authentication and authorization
- Socket `hello` carries a short-lived access token (same identity service as the app); the server resolves the member/staff, church, service, family and class.
- Host and projector capabilities come from the same permission engine (`comp.host`, `comp.view`, `comp.results`, feature switch «المسابقة المباشرة» per church/service). Cross-church or cross-service room access is refused.
- Projector connects with a read-only scoped token created by the host (expires with the room); it receives names according to D74 and never photos or private data.

## 10. Persistence and event log
PostgreSQL tables: `live_competitions`, `live_questions` (snapshot at schedule), `live_rooms (code, status, locked, capacity, show_names)`, `live_joins`, `live_answers`, `live_results`, `live_events (room_id, seq, type, actor, payload, at)`, `audit_log`. Room codes are unique among active rooms (partial unique index `WHERE status IN (...)`); codes are recycled only after the room is archived.

## 11. Scale (church scale)
Typical room 10–150 participants, peak a few hundred rooms per Sunday morning across churches. One worker comfortably holds thousands of sockets; Redis pub/sub fans out per room. Distribution and results are computed once per question, not per client.

## 12. Flutter integration
- `web_socket_channel` with a thin protocol layer; state held in a room store (Riverpod/Bloc) mirroring the server snapshot.
- Clock offset service; countdown rendered from `closesAt − (now + offset)`.
- Audio with `audioplayers`/`just_audio` using the original TOKEN tones (no Kahoot assets), muted by OS silent mode where the platform requires, with the in-app switch and volume.
- Background/foreground: on resume, reconnect and request a snapshot; never trust a locally cached question state.
- Accessibility: answers announce shape + text; timer announced at 10 s and 5 s; large-text layouts tested.

## 12a. Run modes and the church without internet (0.16.1)
The church has no internet. A live multi-device competition therefore needs **either** internet **or** a shared local network (router in the church, host device or a small box as room server, central sync later). Without any shared connection there is no real-time play; the alternative is the **offline individual** mode (pre-loaded on each phone, results synced later). See `docs/OFFLINE_FIRST_ARCHITECTURE.md` §6. The wizard records the chosen mode (`runMode`).

## 13. Open questions for the Product Owner
Grace period length, maximum room size, whether a second device may take over silently, co-hosts, and whether the projector may show full names (D74).
