# Offline Test Plan

Prototype tests run now (browser simulation, `test/accept_v161.py`, O1–O14). Production tests need real phones, the Flutter app and the server — **not run** (they do not exist yet).

| # | Scenario | Prototype test (run) | Production test (planned) |
|---|---|---|---|
| 1 | No internet for 24 hours | stale-data warning logic (O12 uses 1 week) | integration: device clock +24 h, pull refresh, warning |
| 2 | No internet for one week | O12 «آخر مزامنة من أسبوع» warning | offline session expiry at 7 d blocks sensitive ops |
| 3 | 1,000 offline operations | O10 (1,000 manual ops, 2 devices → one attendance each, ≤1 reward each) | 1,000 + 10,000 ops on low-end Android, push time, memory |
| 4 | Attendance from several devices | O3, O5 | 2–5 phones in airplane mode, then sync in random order |
| 5 | Repeated operations | O6 (same op id), O10 | network proxy dropping acks |
| 6 | Close app before sync | O2 (reload keeps the outbox; outbox written immediately) | kill process, reboot, battery pull simulation |
| 7 | Connection lost during sync | O7 | proxy cutting the connection mid-batch |
| 8 | Permissions changed | O11 (suspended author rejected) | role removed between record and sync |
| 9 | Account suspended | O11 | as above + device wipe |
| 10 | Device clocks differ | existing review rule (accept_v11 PR10) | clock skew ±2 h, timezone change |
| 11 | Conflicting edits | design only (`CONFLICT_RESOLUTION_POLICY.md`) | two devices edit same member note / class |
| 12 | Repeated cash requests | O8 (second refused), O9 (server re-check rejects overspend) | concurrent requests from two devices |
| 13 | Storage full | O14 (save failure surfaced, warning clears) | fill device storage, verify attendance still saved |
| 14 | Partial sync failure | O7 | server returns mixed results |
| 15 | Recover pending operations | O2, O7 | app update with pending outbox (schema migration) |
| 16 | Manual sync / auto sync on reconnect | O5 (auto on reconnect), Sync Center button | foreground + background on iOS/Android |
