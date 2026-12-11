# Offline Feature Matrix

Legend: **Full** = works offline, applied locally and synced · **Pending** = recorded offline, final only after the server · **Read** = cached data only · **Online** = needs connection · *Proto* = what the 0.16.1 prototype simulates.

| Function | Member | Servant | Family admin | General admin | Offline mode | Proto |
|---|---|---|---|---|---|---|
| Open app after earlier sign-in | ✓ | ✓ | ✓ | ✓ | Full | yes (storage) |
| Local session check | ✓ | ✓ | ✓ | ✓ | Full (expiry 7 d) | indicator only |
| Show own attendance QR | ✓ | — | — | — | Full (signed, rotating) | yes |
| QR attendance | — | ✓ | ✓ | ✓ | Pending → applied at sync | yes |
| Manual attendance with reason | — | ✓ | ✓ | ✓ | Pending | yes |
| Search members / servants (scope) | — | ✓ | ✓ | ✓ | Full (Read) | yes |
| Follow-up (افتقاد) notes | — | ✓ | ✓ | ✓ | Pending | design |
| Assessment rewards | — | score servant | ✓ | ✓ | Pending | design |
| Allowed data edits | own profile | class data | family data | church data | Pending / conflict rules | design |
| Activities | — | ✓ | ✓ | ✓ | Pending | design |
| Token rewards | — | auto | auto | auto | Pending (shown as pending) | yes (via attendance) |
| Wallet view | ✓ | — | — | — | Read (confirmed + time) | yes |
| Cash withdrawal request | ✓ | — | — | — | Pending, never executed offline | yes |
| Spend / booking | ✓ | — | — | — | Online for confirmation | — |
| Approve money | — | — | ✓ | ✓ | Online | — |
| Permission / role changes | — | — | ✓ | ✓ | Online | — |
| Daily competition (individual) | ✓ | — | — | — | Full after pre-load, result pending | existing daily competition |
| TOKEN Live multiplayer | ✓ | host | host | host | Online or local network only | run-mode setting + warning |
| Notifications | ✓ | ✓ | ✓ | ✓ | Read (received before) | yes |
| Sync Center | ✓ | ✓ | ✓ | ✓ | Full | yes |
