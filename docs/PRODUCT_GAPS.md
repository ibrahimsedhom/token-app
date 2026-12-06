# Product Gaps & Audit — TOKEN 0.13.0

Honest list of what is still missing, partial, or only possible in production. Nothing here is approved; the Product Owner decides.

## 1. Gaps inside the prototype (0.13.0)
| Area | Gap | Suggested next step |
|---|---|---|
| Requirements §84–101 | The original text is still not in this project's files or in anything retrievable here. The archive keeps a consolidated restatement, labelled as not verbatim | Product Owner to paste the original text; it will be archived next to the interpreted mapping |
| Voice notes | No transcript. §240 gives the PO's own description of the two audio requirements (member-profile exception switch; attendance and minimum-token exemption; full cash booking for members serving elsewhere at the same meeting time) — recorded as a description, not as transcript wording | PO to supply the recordings or transcripts |
| Complete-the-verse | Van Dyke is the suggested source but not approved; publishing stays blocked; no Bible text is stored | Church approval and usage rights |
| Audio and image questions | Described by label only (no file storage); audio playback is simulated | File storage in production |
| Smart assistant | Deterministic simulation, no AI provider (by requirement) | Production decision with a child-data policy |
| TOKEN Live across devices | One device, one clock; split view demonstrates several devices | Server-authoritative clock + realtime channel |
| Generated PDF | Printable view → browser «Save as PDF». No generated PDF file (Arabic shaping and fonts need a server renderer) | Server-side PDF in production |
| Visual and real-device review | Automated checks and screenshots only; no physical Android or iPhone test | PO review with the checklist in `MOBILE_REVIEW_GUIDE.md` |
| Accessibility | Labels, focus, touch targets, reduced motion; no full screen-reader audit | Manual audit on devices |

Closed in 0.13: simple/advanced permission modes (R051), unified member profile incl. reading-plan tab (R007), CRUD lifecycle gaps (R004), structured import/export for all question types (R055), question version comparison and restore, personal practice history, genuine XLSX export.

## 2. Production dependencies (cannot be real in a prototype)
Backend + database, production authentication, payments (InstaPay verification), WhatsApp Business API, FCM/APNs, Google Maps/Places, Shorebird code push and store releases, file storage for photos/payment screenshots, server-authoritative live competition timing, audit log storage, backups and monitoring. See `PRODUCTION_ARCHITECTURE.md`.

## 3. Financial audit against the original requirements
| Original requirement | Prototype behaviour | Status |
|---|---|---|
| Tokens never expire | No expiry anywhere; rules have dates only for *earning* | OK |
| No transfers between members | No transfer action or transaction kind exists (test T12) | OK |
| 1 token = 1 EGP | Booking split shows tokens and EGP one-to-one | OK |
| Minimum 25% tokens on bookings | `minPct` per event (default 25%); exempt members pay full cash; voluntary tokens off by default and, when enabled, any whole amount (§229) | OK — PO-selected (FD1, accept_exc) |
| Quarterly withdrawals, minimum 1000 | Existing withdrawal rules unchanged | OK (regression edge/flows) |
| Annual budget 200k expected / 300k ceiling, alerts at 70% / 90% | Existing budget module unchanged | OK (regression) |
| Eight booking states | pending_payment, partially_paid, confirmed, waitlisted, cancelled, refunded, attended, no_show | OK |
| Payment approval separate from booking | Unchanged | OK |
| Annual earning cap (~4000) | Enforced in `checkAward`, rule simulator and live rewards (tests T10, L26) | OK |
| Reversal instead of negative balance | Every correction (attendance, daily quiz, TOKEN Live, administrative) goes through one engine: exact transaction, idempotent, partial reversal + reconciliation, never negative, never deletes (FN1–FN4, FN18, CP8) | OK |
| Original reward values (§180) | vespers 15 weekly; meeting 15 until 19:00 Cairo, 8 after; liturgy 15; Bible 5, weekly cap 10; special 5; initiative 20 ×2/month; encourage 20 ×1/month; monthly 25; retreat 50 quarterly; conference 30; team competition 5 per winning member; streak 20/35/50 at 4/8/12 weeks | OK (FN12, CP10) |
| Rule precedence and conflicts | class → family → church; same-level overlap rejected; disabled / zero never fall back | OK (FN5–FN9) |
| Account deletion | Never forfeits the balance; closing is refused while bookings, withdrawals or reservations are open; open reconciliations and cash dues stay open and recorded | OK (FN15–FN16, CL1–CL4, CR7, CR8) — PO-selected (§222) |
| Final waiver of a financial difference | General Admin or explicitly delegated `reconcile.waive` | OK (R1–R3) |
| Rewards from new modules | TOKEN Live → `live_comp` rule (extra-items monthly cap + annual cap); reading plans → `bible` rule inside the original weekly Bible cap | Awaiting owner review |

## 4. UX review notes
- Long lists in the permissions centre are grouped like the role matrix and filterable (الكل / المسموح / المخصص).
- TOKEN Live answer cards use colour **and** shape **and** text; timers are numeric as well as a bar; reduced motion removes confetti and countdown animation.
- Every simulated integration is labelled on the screen ("محاكاة", "تجريبي").
- 0.11: staff member profile has tabs; the Mobile Review Center gives the PO quick links, a checklist and theme switching.
- 0.13: the member profile is the operational workspace (direct actions, reading plans with reminders, practice summary, account activity, audit) and hides financial, pastoral and address sections from roles without those permissions.
- Remaining polish: the plan progress list can be long for big families (no pagination); the export preview table scrolls horizontally inside its card on phones (the page itself doesn't).
