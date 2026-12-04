# Product Decisions Log — TOKEN 0.10.0

Every item below is implemented in the prototype as a **proposal awaiting Product Owner confirmation** unless it is marked as coming from the Product Owner's own specification. Nothing here is a final approval.

| # | Decision | Source | Status |
|---|---|---|---|
| D1 | Permission precedence: individual Deny → individual Allow → responsibility → role; locked role permissions cannot be denied | Spec §136–139 (Deny over Allow) + team detail (locked) | Awaiting confirmation |
| D2 | Protected permissions (financial, permissions, rules, structure, releases, sensitive export) only by the General Admin | Spec §136–139 (financial/delegation guards) | Awaiting confirmation |
| D3 | Overrides may expire; expired overrides silently return to inherited and are listed as ended | Spec (temporary permissions) | Awaiting confirmation |
| D4 | Registration approval is the default for new families; existing families keep their saved setting (ابتدائي and خريجين are configured "direct" in the demo) | Spec §140 | Awaiting confirmation |
| D5 | Final waiver of a reconciliation difference requires the General Admin or an explicit, audited `reconcile.waive` delegation; family admins send a settlement request | Spec §142 | From specification |
| D6 | Voluntary token use by exempt members stays **off** by default; when on, the member chooses 0 / 100 / 200 tokens + cash; nothing is deducted automatically | Spec §143 | Proposed policy |
| D7 | A value change on a rule that already applied becomes a new version record from today; the previous version closes yesterday, so history and corrections keep the old value | Spec (prospective changes) + team design | Awaiting confirmation |
| D8 | Church-wide token rules are edited by the General Admin; family admins can create rules for their own family only | Team proposal | Awaiting confirmation |
| D9 | TOKEN Live rewards are granted at **publish**, not at the end of the run, so the host can review; each participant is rewarded once per competition | Team proposal | Awaiting confirmation |
| D10 | Live winner: most correct → lowest total response time of correct answers → shared rank; shared first place gets the first reward each | Spec §151 + team detail (shared reward) | Awaiting confirmation |
| D11 | Live points (500–1000 by speed) are display-only and never tokens | Spec ("points ≠ tokens") | From specification |
| D12 | Live reward cap: `live_comp` rule (default 50) counts in the monthly extra-items cap and the annual cap | Team proposal | Awaiting confirmation |
| D13 | Simulated participants are labelled «تجريبي», never receive tokens, and can be disabled per family | Team proposal | Awaiting confirmation |
| D14 | Skipping a live question is allowed only while it is open; after lock the host uses «إلغاء سؤال» in regrading | Team design (keeps timing consistent for everyone) | Awaiting confirmation |
| D15 | Reading-plan tokens use the original Bible rule (5 tokens) and share the original weekly Bible cap (10) with the daily Bible question; late readings are recorded without tokens; a wrong answer records the reading without tokens | Spec ("original Bible limits") + team detail | Awaiting confirmation |
| D16 | Class servants create class plans; family-wide plans belong to the family admin | Team proposal | Awaiting confirmation |
| D17 | Address is visible to the member and to staff in scope with `members.address`; changes are audited; location is read once on request; no tracking | Spec §153 | Awaiting confirmation |
| D18 | Imported members are created without accounts; accounts come from bulk provisioning with single-use links valid 72 h; no plaintext passwords are exported or sent | Spec (prefer single-use expiring links; never export plaintext passwords) + team (72 h) | Awaiting confirmation |
| D19 | Sensitive export fields (phones, guardian, address) need `export.sensitive` and are audited | Spec (audit sensitive exports) + team permission | Awaiting confirmation |
| D20 | Payments and follow-ups never show details on the lock screen; other categories hide details by default | Spec (no confidential lock-screen previews) | Awaiting confirmation |
| D21 | Updates never interrupt an active live competition, attendance, payment or unsaved form; restart is deferred | Spec §156 | From specification |
| D22 | `releases.manage` belongs to no role; assigned individually to a technical owner | Spec (technical release permissions separate) | Awaiting confirmation |
| D23 | Kahoot-inspired mode is named «TOKEN Live / المسابقة المباشرة», with no Kahoot branding, no PIN and no QR; members join with their existing accounts | Spec §146 | From specification |
