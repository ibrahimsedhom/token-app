# Mobile Review Guide — TOKEN 0.14.1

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

## New in 0.13.0 — 10 more minutes

| # | Do this | You should see |
|---|---|---|
| 21 | «الأدوار والصلاحيات» → a servant → «بسيط» | Ten responsibilities in plain Arabic; each shows what it grants, scope, duration, who is affected, sensitive operations and the effect |
| 22 | Apply one, then switch to «متقدم» | The same grants as individual permissions — switching back and forth changes nothing |
| 23 | Open a member's profile as a servant | Direct actions at the top; tabs for reading plans (with «فكّره»), practice summary, account activity and audit |
| 24 | «بنك الأسئلة» → the clock icon on a question | Every version, side-by-side comparison with changes highlighted, where it was used, and «رجّع النسخة دي» |
| 25 | «رفع ملف أسئلة» → «ملف منظم لكل الأنواع» → download the JSON template, paste it, analyse | Preview of all ten types, a wrong row you can correct in place, safe retry |
| 26 | As a member: «تدريب ومراجعة» → answer two → «سجل تدريبي» | Your own sessions, topics and questions to revise — no tokens, no ranking |
| 27 | «التصدير» → «Excel (.xlsx)» | A real Excel file; «طباعة / PDF من المتصفح» is clearly the browser's print, not a generated PDF |

## New in 0.14.0 — final design review (15 minutes)

| # | Where | What you should see |
|---|---|---|
| 28 | As General Admin: «المزيد» → «إعدادات التشغيل والبيانات» | Ten sections; each value has a description, default, preview; save asks first; «إلغاء» and «رجوع للافتراضي»; a history at the bottom |
| 29 | As مارينا: «عنواني» → «ضيف عنوان» | Country, governorate/district suggestions, postal code; save without the map works; «شيل العنوان» asks first |
| 30 | As General Admin: «المزيد» → «المواقع» → a family → «حدد المكان» | Search with suggestions, «العنوان ده مش موجود», invalid link, GPS off, map loading error with retry, offline; coordinates and nearest place |
| 31 | As مريم: a member's profile → «زيارة رعوية» | Call buttons, «حدد الزيارة», then «سجّل النتيجة» with the next follow-up; history; opening navigation is recorded |
| 32 | «مركز إدارة البيانات» → «نوع السجلات» → «الخدام» | Source → mapping → review with total/valid/new/existing/duplicate/needs-correction; «صحّح السطر» before importing |
| 33 | «إدارة الحسابات» → «تجهيز بالجملة» | Username preview in the configured pattern; existing active accounts are not recreated |
| 34 | «مركز إرسال الدعوات» | Account status and invitation status side by side; filters (consent, valid WhatsApp number…); choose member or guardian; preview and confirm; progress bar; «وصلت/اتقرت» only in production |
| 35 | «إدارة إصدارات التطبيق» (technical permission) | Android/iOS current releases, latest and minimum supported versions, four release kinds incl. «إعدادات السيرفر» |
| 36 | «تحديث التطبيق» → «محاكاة: من غير نت», then download and restart | Offline check message; «محتاج إعادة تشغيل»; «التحديث اتطبق بنجاح» |
| 37 | Any list: pull down from the top | «اسحب للتحديث» → «بنحدّث…» |
| 38 | Change a photo → «صوّر بالكاميرا» → «ارفض» | Clear denied message with guidance; «اختار من المعرض» as an alternative |
| 39 | On a tablet | Wider content column; nothing stretched or cut |
| 40 | «مركز السيناريوهات» → «مراجعة التصميم §101» | 30 scenarios, each opens the right screen as the right account |

## New in 0.14.1 — five minutes

| # | Where | What you should see |
|---|---|---|
| 41 | As General Admin: «مركز إرسال الدعوات» → a member → «الموافقة» | Each message type per recipient (account holder / guardian) with its state; record with source and date; history at the bottom |
| 42 | Same screen, try to send without consent | Nothing is sent; the reason is shown with the in-person alternative |
| 43 | Record a refusal, then try to grant as admin | Refused: «مينفعش تجاوز إداري» |
| 44 | As مارينا: «موافقات الواتساب» | She can grant, decline or withdraw her own consent; her app keeps working after declining |
| 45 | «إدارة الحسابات» → «طلبات الإغلاق» | «الدخول مقفول — التسوية المالية مستنية» with the exact obligations; «إغلاق نهائي» only after they are settled |
| 46 | «مركز السيناريوهات» → «مراجعة الأدوار §260» | One entry per role (8) plus D64; each opens the right home as the right account |

## Real-device review checklist (Android and iPhone)

Automated browser checks are **not** a device test. Nothing below has been done on a physical phone yet. Tick each item on one recent Android phone (Chrome) and one iPhone (Safari), portrait and landscape.

| # | Area | Check on the device | Android | iPhone |
|---|---|---|---|---|
| 1 | Arabic RTL | Text, icons, back arrows and swipes all run right-to-left; numbers stay readable | ☐ | ☐ |
| 2 | Layout | No sideways scrolling on any screen; nothing cut off at the edges | ☐ | ☐ |
| 3 | Safe areas | Notch / dynamic island and the home indicator never cover the header, tab bar or buttons | ☐ | ☐ |
| 4 | Navigation | Tab bar, back button and the system back gesture behave like a native app | ☐ | ☐ |
| 5 | Bottom sheets | Open, scroll inside, close by swipe or ✕; the page behind doesn't scroll | ☐ | ☐ |
| 6 | Forms and keyboard | The focused field stays visible above the keyboard; the right keyboard appears (numbers, phone); «Next» moves between fields | ☐ | ☐ |
| 7 | Dark mode | Follows the phone setting; all text readable; no white flashes | ☐ | ☐ |
| 8 | Large text | With the largest system font, labels wrap instead of overlapping | ☐ | ☐ |
| 9 | Touch targets | Every button, chip and switch is easy to hit with a thumb | ☐ | ☐ |
| 10 | Long Arabic names | A very long member name wraps in lists, profiles and sheets | ☐ | ☐ |
| 11 | Large lists | A class with hundreds of members scrolls smoothly; search finds names quickly | ☐ | ☐ |
| 12 | States | Spinner, skeleton, button loading, disabled, empty, success, error and retry all look right (`x-states`) | ☐ | ☐ |
| 13 | Offline | Airplane mode: offline banner; attendance scans queue and sync later | ☐ | ☐ |
| 14 | Permission denied | A servant opening an admin link sees a clear «مش مسموح» screen | ☐ | ☐ |
| 15 | Unsaved changes | Leaving a half-filled form warns first; updates wait | ☐ | ☐ |
| 16 | Sound | Success/error sounds play; silent mode and the in-app switch mute them | ☐ | ☐ |
| 17 | Branding | Church colours and the TOKEN identity look right on the real screen | ☐ | ☐ |
| 18 | Location permission | «موقعي الحالي»: allow once, deny, GPS off — each shows a clear state; nothing tracks in the background | ☐ | ☐ |
| 19 | Camera and gallery | Photo change asks for camera/gallery permission; denying shows guidance | ☐ | ☐ |
| 20 | Pull to refresh | Pulling at the top of a screen shows the indicator and refreshes | ☐ | ☐ |
| 21 | Tablet | A tablet shows the wider layout without sideways scrolling | ☐ | ☐ |
| 22 | Links out | «افتح في الخرائط» and «مشاركة واتساب» open the phone's maps / WhatsApp apps | ☐ | ☐ |
| 23 | Notifications | Permission prompt, lock-screen preview without private details, tapping opens the right screen | ☐ | ☐ |
| 24 | WhatsApp hand-off | «واتساب» buttons appear only for recipients with recorded consent; otherwise the in-person alternative is shown | ☐ | ☐ |

Record the phone model, OS version and any screenshot of a problem next to the item.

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
