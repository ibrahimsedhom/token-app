# Mobile Review Guide — TOKEN 0.12.0

This guide is for the Product Owner reviewing the prototype on a phone. It's a review aid, not an approval.

## Open the prototype

- Claude artifact «توكن», or GitHub Pages: https://ibrahimsedhom.github.io/token-app/
- Demo accounts are fictional. Staff password: `1234`. Member passwords are set per member in the demo data.
  The quickest way in is the account list on the login screen or «كمّل بآخر حساب تجريبي».
- Everything is saved in this browser only. «ترجّع البيانات التجريبية» in the demo panel restores the demo.

## Mobile Review Center

Tap the small flask button «وضع العرض» on any screen, then **«مركز المراجعة على الموبايل»** (route `#x-review`). It has:

1. **Current screen**: width in pixels (small phone / phone / large phone / tablet) and light / dark / system buttons.
2. **Quick links**: each one switches to the right demo account and opens the screen:
   roles and permissions, accounts and links, deletion requests, «نسيت كلمة السر», TOKEN Live, question types and
   bank statistics, token rules, exports, a member profile with tabs, practice, and the scenario centre.
3. **Mobile acceptance checklist** (10 items). Your ticks are saved in this browser only.

## Suggested 15-minute review

| # | Do this | You should see |
|---|---|---|
| 1 | Quick link «الأدوار والصلاحيات» → «المحاكي», pick مايكل, family خريجين, permission «جدولة ونشر المسابقات» | A clear allowed/denied answer with its reason |
| 2 | «إدارة الحسابات» → open a member → «إنشاء دعوة تفعيل» → «واتساب» | Arabic message with the link. Opening WhatsApp is not counted as delivered |
| 3 | Same member → «افتح الرابط (معاينة)» → set a password | «تم تفعيل الحساب» with no automatic sign-in |
| 4 | Log out → «نسيت كلمة السر؟» → any username | The same neutral answer for every name |
| 5 | «المسابقة المباشرة» → a finished competition → «عرض مقسوم» | Host + two participants + shared clock, labelled as a simulation |
| 6 | Live wizard → «الأسئلة» → «مساعد إعداد المسابقات الذكي» | Labelled «محاكاة»; nothing is added until you tick each question |
| 7 | «قواعد التوكن» → try two family rules that overlap partly | The second one is rejected as overlapping |
| 8 | «التصدير» → «تقرير الحضور» with a date range | Row count shown; the file has every row |
| 9 | Member profile (as مريم) → the tabs | Basic data, account, attendance & corrections, wallet, bookings, exceptions, care, reading & competitions, history |
| 10 | As مارينا → «تدريب ومراجعة» | Feedback, no tokens, no ranking |
| 11 | Switch to the dark theme and repeat a couple of screens | Readable text, no white flashes |
| 12 | Turn the phone sideways / try a tablet | No sideways scrolling |

## New in 0.12.0 — 10 more minutes

| # | Do this | You should see |
|---|---|---|
| 13 | As General Admin: «المزيد» → «قرارات صاحب المنتج» | Each open decision in plain Arabic: what happens now, alternatives, recommendation, impact. «موافقة تجريبية» is recorded as a demo response only |
| 14 | «الأدوار والصلاحيات» → a servant → «قوالب جاهزة» → «تغطية فصل أثناء غياب الخادم» | Scope picker (family or class only), 14-day expiry pre-filled, the permissions it adds, the number of members affected |
| 15 | Same screen → search «تصدير» | Only matching permissions; sensitive ones carry «حساسة» |
| 16 | «بنك الأسئلة» → new question → type «ترتيب» / «توصيل» / «إجابة قصيرة» → «معاينة المشارك» | Participant view of each type; polls have no correct answer; «كمّل الآية» refuses to publish without an approved source |
| 17 | As a member, start today's competition, then «تحديث التطبيق» → check → download → apply | «التحديث مستني: إنت بتحل المسابقة اليومية» — your answers stay |
| 18 | «إدارة الإصدارات» | Platform, build number, patch number, environment, type (security updates cannot be postponed) |
| 19 | «حالات واجهة المستخدم» | Loading, skeletons, button loading, disabled, empty, success, error/retry, offline, permission denied, confirmation, unsaved changes, sound |
| 20 | Turn the phone sideways | Compact header and tab bar so the content has room |

Automated screenshots of the new screens in four configurations (360 light, 390 dark, 844×390 landscape, 125 % zoom) are in `docs/ux/`. They are evidence from headless Chrome, not a replacement for this review on your phone.

## What is simulated

- Sign-in, passwords, sessions and devices (browser-local; production uses a real server).
- WhatsApp sending and delivery, notifications, maps, payments, file storage, Shorebird updates.
- Live competition timing on one device. Production needs server-authoritative timing.
- The smart competition assistant (fixtures, no AI provider).

## Known limitations to keep in mind

- Complete-the-verse questions cannot be published until an approved Bible text is chosen; audio questions use a simulated player.
- Teams can be formed automatically or edited manually; which policy to keep is a PO decision (U4 / D48).
- The balance settlement of a closed account is undecided (U1).
- Viewport, landscape, dark-theme contrast, zoom, keyboard and touch-target checks are automated (accept_v12 UX1–UX10). A full visual pass on a real Android and iOS phone is still a manual review.
