# Security Review — TOKEN 0.15.0 (prototype)

Scope: the Super Admin level, multi-church isolation, assignments and feature switches. The prototype runs in the browser; every rule below is enforced in the store actions and the central authorization engine (not only hidden in the UI) and must be repeated server-side in production.

| Threat | Control | Evidence |
|---|---|---|
| Super Admin reads pastoral / personal / financial data | Super role template has none of these permissions; `authorize` refuses `SENSITIVE_READ` for a Super Admin unless another Super Admin granted read access for the current day with a reason (audited, revocable) | SA25 |
| Self-escalation | nobody assigns a responsibility to themselves, edits their own overrides, opens sensitive access for themselves, creates a Super Admin from ordinary account screens, or grants a permission they do not hold in that scope | SA12 |
| Losing administration | the last active Super Admin cannot be suspended; the last General Admin of a church cannot be removed | SA13 |
| Cross-church access | `scopeOf` limits a General Admin and a competition official to their own church; `generalOver` / `generalOverFamily` guard account, role, override, family and staff actions; transfers across churches are refused | SA11, SA24, SB3, SB4, SB7 |
| Shared settings changed by one church | role templates, operational settings, security policy and church location (`ch1`) need a Super Admin once more than one church exists | SA12 (`setRolePerm`) |
| Suspended church keeps working | sign-in of that church's accounts is refused until reactivation; nothing is deleted | SB6 |
| Destructive changes | no hard delete of churches, services, families or classes; archiving refuses entities with active members or active services; reason required for every status and responsibility change | SB6, SB7 |
| Untraceable changes | audit entries carry actor, time, action, entity, before, after, reason and scope | SA20 |
| Passwords | new accounts get a random temporary password that is never displayed or sent; activation goes through single-use links from the invitations centre with recorded WhatsApp consent (D64) | SA4 |
| Disabled features used anyway | route hiding plus action guards refuse the action for the scope; data stays | SA15 |

## Residual risks (prototype)
- Client-side storage: anyone with the device can edit local data; production needs server enforcement, sessions and an append-only audit store.
- The sensitive-access grant lasts until the end of the day; the production duration and approval flow are a Product Owner decision (D67).
- Shared settings across churches (D69) affect the production data model.
