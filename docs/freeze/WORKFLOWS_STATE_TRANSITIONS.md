# TOKEN — Workflows and State Transitions (design freeze 0.14.1)

States are the exact values stored by the prototype (`app/src/types.ts`). Every transition is a store action that checks authorization and writes an audit entry where marked ✎. Arabic labels are those shown in the app.

| Entity | States | Transitions (actor) |
|---|---|---|
| Registration request | draft → pending → (correction ↔ pending) → approved → activated; pending → rejected | member/guardian submits; family admin requests correction, approves or rejects ✎; activation by the member's link |
| Account (member/staff) | active ⇄ suspended; inactive (closed access) | admin suspends/reactivates ✎; closure flow below |
| Closure request (D58) | requested → approved → settling → closed; requested → rejected; approved → closed (no obligations) | member requests; family admin reviews ✎; «قفل» disables access → settling if any obligation ✎; «إغلاق نهائي» only when none remain ✎ |
| Activation / reset invitation | created → sent → activated; created/sent → failed → sent (retry); → expired; → revoked | provisioning creates; distribution centre sends (D64 consent re-checked every send) ✎; person activates; housekeeping expires; reissue revokes ✎ |
| Recovery request | requested → issued / rejected | servant requests; class/family admin issues (privileged accounts: General Admin) ✎ |
| WhatsApp consent (D64) | not recorded → granted / declined; granted → withdrawn; declined/withdrawn → granted **only by the person himself** | authorized staff in scope record with source ✎; person in «موافقات الواتساب» ✎ |
| Session (attendance) | scheduled → open → closed; closed → open (≤ 48 h, reason) | servant/admin ✎ |
| Attendance correction | pending → applied / rejected | servant requests; approver decides; tokens reversed exactly ✎ |
| Event | draft → soon → open → closed; closed (future) → open with reason | family admin / General Admin ✎ |
| Booking | pending_payment → partially_paid → confirmed → attended / no_show; waitlisted → pending_payment; any open → cancelled → refunded | member books; collector approves payments; auto-cancel after deadline; refund by schedule ✎ |
| Payment | submitted → verified / rejected | member uploads; designated class collector decides ✎ |
| Withdrawal | pending → approved / rejected / cancelled | member requests; finance approver ✎ |
| Reconciliation | open → resolved | finance approver settles (reversal posted) ✎ |
| Member exception | pending → active → revoked (→ restored) ; pending → rejected | servant/admin requests; approver decides ✎ |
| Token rule | draft → active → inactive | General Admin / family admin per scope ✎ |
| Competition (daily) | draft → review → scheduled → (running by time) → closed → results; scheduled → cancelled; → archived | competition official ✎ |
| TOKEN Live | Draft → Pending Review → Approved → Scheduled → Waiting Room → Countdown → Live ⇄ Paused → Grading → Finished → Results Published; Cancelled; Archived | competition official / host ✎ |
| Question | draft (verse drafts per D62) → usable; versions with restore | competition official ✎ |
| Reading plan | draft → active → archived | family admin / servant per permission ✎ |
| Visit plan | scheduled → done / cancelled (reason) | servant with address access ✎ |
| Organisational change | scheduled → done | admins (transfer, assign, promote, graduate, archive, restore) ✎ |
| Release | draft → rolling → released → rolled_back | release manager ✎ |
| Client update | idle → checking → none / available / offline / failed; available → downloading → ready (restart required) → none (completed); store_required; deferred | the app; deferral during critical work |

## Key end-to-end workflows
1. **Onboarding**: data centre import (review, correct, confirm) → bulk provisioning (username preview) → record WhatsApp consent → send invitations (preview, confirm, queue) → member activates by link.
2. **Weekly attendance**: open session → QR/manual → close → rewards through the rule engine → corrections with reversal.
3. **Trip booking**: member books (tokens + cash) → InstaPay evidence → class collector approves → confirmation → attendance / refund by schedule.
4. **Daily competition**: bank → schedule → attempt window → close → grading → results after close → rewards.
5. **TOKEN Live**: wizard → review → waiting room → live with host control → grading → celebration → publication → rewards.
6. **Pastoral care**: absence alert → follow-up → visit planned → outcome and next follow-up.
7. **Account closure**: request → review → access disabled / settlement pending → settle obligations → final closure.
