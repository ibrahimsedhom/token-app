# Product Gaps & Audit — TOKEN 0.11.0

Honest list of what is still missing, partial, or only possible in production. Nothing here is approved; the Product Owner decides.

## 1. Gaps inside the prototype
| Area | Gap | Suggested next step |
|---|---|---|
| Requirements §84–101 | The original text of addendum §84–101 was not found in any upload or retrievable conversation. It is documented as missing, not reconstructed | Product Owner to resend the text |
| Voice notes | Two voice recordings exist; no transcripts are available in this environment | Product Owner to confirm the content in writing |
| Question types | Order, matching, short text and poll have tested grading contracts but no interface; complete-the-verse is a proposal (U3); audio deferred | Build the interfaces after PO review |
| Team formation | Automatic balanced split only; manual team selection not implemented (U4) | PO decision |
| Smart assistant | Fixture simulation (3 topics, 11 questions); no real AI drafting | Production: server-side drafting behind human review |
| TOKEN Live across devices | Timing derives from one run record and clock on one device; the split view demonstrates three devices on one screen | Production: server-authoritative clock + realtime channel |
| Personal practice history | Practice results are not stored (by design) | PO decision |
| Question bank history | Version number shown, no field-level diff | Add history view if needed |
| Closed-account balance | Kept recorded; settlement policy undecided (U1) | PO decision |
| General Admin recovery | No procedure for recovering the General Admin account itself (U5) | PO decision |
| Notifications | Delivery, OS badges and background behaviour are simulated | FCM/APNs in production |
| Map | Fictional map box around Haram; no geocoding | Google Maps SDK + Places in production |
| Exports | PDF is "print / save as PDF"; no XLSX (CSV opens in Excel) | Server-side PDF/XLSX if required |
| Visual review | Automated overflow checks at 320/360/390/430/768 px and a dark-mode check on key screens; not every route was screenshot-reviewed in dark mode | Manual pass on a real phone (Mobile Review Center) |
| Accessibility | Labels, focus, touch targets and reduced motion handled; no full screen-reader audit | Manual audit |

## 2. Production dependencies (cannot be real in a prototype)
Backend + database, production authentication, payments (InstaPay verification), WhatsApp Business API, FCM/APNs, Google Maps/Places, Shorebird code push and store releases, file storage for photos/payment screenshots, server-authoritative live competition timing, audit log storage, backups and monitoring. See `PRODUCTION_ARCHITECTURE.md`.

## 3. Financial audit against the original requirements
| Original requirement | Prototype behaviour | Status |
|---|---|---|
| Tokens never expire | No expiry anywhere; rules have dates only for *earning* | OK |
| No transfers between members | No transfer action or transaction kind exists (test T12) | OK |
| 1 token = 1 EGP | Booking split shows tokens and EGP one-to-one | OK |
| Minimum 25% tokens on bookings | `minPct` per event (default 25%); exempt members follow the exception policy (cash only unless voluntary tokens are approved; then any whole amount 0…max) | OK — voluntary tokens awaiting owner decision |
| Quarterly withdrawals, minimum 1000 | Existing withdrawal rules unchanged | OK (regression edge/flows) |
| Annual budget 200k expected / 300k ceiling, alerts at 70% / 90% | Existing budget module unchanged | OK (regression) |
| Eight booking states | pending_payment, partially_paid, confirmed, waitlisted, cancelled, refunded, attended, no_show | OK |
| Payment approval separate from booking | Unchanged | OK |
| Annual earning cap (~4000) | Enforced in `checkAward`, rule simulator and live rewards (tests T10, L26) | OK |
| Reversal instead of negative balance | Every correction (attendance, daily quiz, TOKEN Live, administrative) goes through one engine: exact transaction, idempotent, partial reversal + reconciliation, never negative, never deletes (FN1–FN4, FN18, CP8) | OK |
| Original reward values (§180) | vespers 15 weekly; meeting 15 until 19:00 Cairo, 8 after; liturgy 15; Bible 5, weekly cap 10; special 5; initiative 20 ×2/month; encourage 20 ×1/month; monthly 25; retreat 50 quarterly; conference 30; team competition 5 per winning member; streak 20/35/50 at 4/8/12 weeks | OK (FN12, CP10) |
| Rule precedence and conflicts | class → family → church; same-level overlap rejected; disabled / zero never fall back | OK (FN5–FN9) |
| Account deletion | Never forfeits the balance automatically | OK (FN15–FN16); settlement policy open |
| Final waiver of a financial difference | General Admin or explicitly delegated `reconcile.waive` | OK (R1–R3) |
| Rewards from new modules | TOKEN Live → `live_comp` rule (extra-items monthly cap + annual cap); reading plans → `bible` rule inside the original weekly Bible cap | Awaiting owner review |

## 4. UX review notes
- Long lists in the permissions centre are grouped like the role matrix and filterable (الكل / المسموح / المخصص).
- TOKEN Live answer cards use colour **and** shape **and** text; timers are numeric as well as a bar; reduced motion removes confetti and countdown animation.
- Every simulated integration is labelled on the screen ("محاكاة", "تجريبي").
- 0.11: staff member profile has tabs; the Mobile Review Center gives the PO quick links, a checklist and theme switching.
- Remaining polish: the plan progress list can be long for big families (no pagination); the export preview table scrolls horizontally inside its card on phones (the page itself doesn't).
