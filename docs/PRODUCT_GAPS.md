# Product Gaps & Audit — TOKEN 0.10.0

Honest list of what is still missing, partial, or only possible in production. Nothing here is approved; the Product Owner decides.

## 1. Gaps inside the prototype
| Area | Gap | Suggested next step |
|---|---|---|
| CRUD audit (§13–14) | No entity-by-entity checklist proving create / view / edit / archive / restore / delete-policy for every entity | Run a CRUD sweep per entity and record it here |
| Unified member profile (§19) | Reading-plan progress and competition history are not tabs inside the staff view of a member | Add two tabs reusing `MemberLive` / plan progress |
| Scoped individual overrides | The family scope of an override is stored and shown, but actions check the permission church-wide for that person | Enforce per family on the server (`hasPermIn(familyId)`) |
| TOKEN Live across devices | Synchronization is computed from one shared run record and clock on one device; two real phones cannot join each other | Production: server-authoritative clock + realtime channel |
| Live host preview | Host has no "participant view" preview in the same screen | Optional: read-only participant panel |
| Reading plans | No plan-completion bonus (only per-reading Bible tokens inside the weekly cap); no audio/reading text | Product decision |
| Activation link before login | The activation screen opens from the invitations centre preview; a real deep link from outside the app needs the native app/router | Production deep links |
| Notifications | Delivery, badges on the OS icon, and background behaviour are simulated | FCM/APNs in production |
| Map | Fictional map box around Haram; no geocoding | Google Maps SDK + Places in production |
| Exports | PDF is "print / save as PDF"; Excel export not offered (CSV opens in Excel) | Server-side PDF/XLSX if required |
| Dark-mode visual sweep for new 0.10 screens | Screens use theme variables; a full dark screenshot review of every new screen was not completed in this round | Visual review pass |
| Accessibility audit | Labels, focus and reduced motion handled on new screens; no full WCAG audit with a screen reader | Manual audit |

## 2. Production dependencies (cannot be real in a prototype)
Backend + database, production authentication, payments (InstaPay verification), WhatsApp Business API, FCM/APNs, Google Maps/Places, Shorebird code push and store releases, file storage for photos/payment screenshots, server-authoritative live competition timing, audit log storage, backups and monitoring. See `PRODUCTION_ARCHITECTURE.md`.

## 3. Financial audit against the original requirements
| Original requirement | Prototype behaviour | Status |
|---|---|---|
| Tokens never expire | No expiry anywhere; rules have dates only for *earning* | OK |
| No transfers between members | No transfer action or transaction kind exists (test T12) | OK |
| 1 token = 1 EGP | Booking split shows tokens and EGP one-to-one | OK |
| Minimum 25% tokens on bookings | `minPct` per event (default 25%); exempt members follow the exception policy (cash only unless voluntary tokens are approved) | OK — voluntary tokens awaiting owner decision |
| Quarterly withdrawals, minimum 1000 | Existing withdrawal rules unchanged | OK (regression edge/flows) |
| Annual budget 200k expected / 300k ceiling, alerts at 70% / 90% | Existing budget module unchanged | OK (regression) |
| Eight booking states | pending_payment, partially_paid, confirmed, waitlisted, cancelled, refunded, attended, no_show | OK |
| Payment approval separate from booking | Unchanged | OK |
| Annual earning cap (~4000) | Enforced in `checkAward`, rule simulator and live rewards (tests T10, L26) | OK |
| Reversal instead of negative balance | Attendance correction and live regrade reverse the exact original transaction; uncovered amounts go to reconciliation | OK |
| Final waiver of a financial difference | General Admin or explicitly delegated `reconcile.waive` | OK (R1–R3) |
| Rewards from new modules | TOKEN Live → `live_comp` rule (extra-items monthly cap + annual cap); reading plans → `bible` rule inside the original weekly Bible cap | Awaiting owner review |

## 4. UX review notes (0.10 screens)
- Long lists in the permissions centre are grouped like the role matrix and filterable (الكل / المسموح / المخصص).
- TOKEN Live answer cards use colour **and** shape **and** text; timers are numeric as well as a bar; reduced motion removes confetti and countdown animation.
- Every simulated integration is labelled on the screen ("محاكاة", "تجريبي").
- Remaining polish: the plan progress list can be long for big families (no pagination); the export preview table scrolls horizontally on phones.
