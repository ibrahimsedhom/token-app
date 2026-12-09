# Mobile UX Review — TOKEN 0.15.0 (automated, not a physical-device review)

| Area | Result | Evidence |
|---|---|---|
| Layout at 320 / 390 / 768 px | no horizontal overflow on all 18 Super Admin screens | `accept_v15` SA22 (also run with the CI runner's fallback Arabic font) |
| Navigation | own 5-tab bottom bar (لوحة التحكم، الهيكل، المسؤولين، المميزات، النظام); sidebar from 960 px | SB9 |
| Long forms | wizard split into 10 steps with a progress bar, step chips, previous/next, draft save; forms in bottom sheets | SA3a |
| Touch targets | existing 44 px rule for buttons and chips; tree nodes 48 px | design system |
| States | skeleton on the dashboard, empty states with an action on every list, Arabic error toasts, confirmation/reason sheets before status changes, unsaved-changes protection on church form, admin form and wizard | SA1, SA2, SA3a |
| RTL and copy | Arabic (Egyptian) labels, LTR only for phones, e-mails and usernames | visual check of the screens |
| Dark mode | uses the shared theme variables | design system |

**Not done:** no physical iPhone or Android device test was performed. Use `docs/MOBILE_REVIEW_GUIDE.md` on real devices before visual approval.
