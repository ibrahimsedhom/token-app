# Original Requirements — Token_Requirements_No_Expiry

> Sources (provided by the Product Owner on 2 December 2026):
> - `Token_Requirements_No_Expiry.pdf` — Arabic, version 1.0 developer draft (authoritative original).
> - `Token_Application_Requirements_EN.pdf` — English version of the same document.
> - An earlier Arabic draft of the same document under the working name «طايو» with «نقط» instead of «توكن».
>
> The English text below is extracted from the PDF verbatim (layout flattened). The Arabic text is a machine extraction from the PDF: some Arabic letter forms (for example «اإل» instead of «الإ») are extraction artefacts, not the author's spelling. When in doubt, the PDF files are the authority; they are kept outside the public repository.

## 1. English version (Token_Application_Requirements_EN.pdf)

```text
TOKEN / APPLICATION REQUIREMENTS

Token — Application Requirements Document
Version 1.0 — Developer Draft

1. Overview
Token is a mobile application that links ministry members’ attendance and participation to a token-based
rewards system. One token equals EGP 1. Tokens can be redeemed for trips, summer retreats and
conferences, or withdrawn as cash once per quarter, subject to conditions. The expected number of members
is approximately 150.

Objectives
• Encourage regular attendance at Vespers, ministry meetings and Divine Liturgy, as well as Bible reading.
• Simplify attendance recording and tracking for servants using QR codes.
• Automated pastoral follow-up: servants can identify absent members and those requiring follow-up.
• Manage events and registrations (trips, summer retreats, conferences and seasonal programs) in one
place.

Success metrics
• Weekly attendance rate.
• Number of monthly active members.
• Percentage of prolonged absence cases followed up within one week.
• Fund expenditure compared with the approved budget.

2. Roles and permissions
Role

Permissions

Ministry Coordinator

Access all classes; approve withdrawal requests; configure tokens and budget;
create events; access reports.

Class Servant

Scan attendance for their class (Vespers, meeting, Divine Liturgy); view members,
tokens and absences; conduct follow-up.

Scoring Servant

Record assessed activities (initiative, spiritual retreat, competitions and special
meetings) across all classes.

Member

Personal QR code, balance and token history; events and registration; withdrawal
requests; class rankings.

Page 1

TOKEN / APPLICATION REQUIREMENTS

3. Token system
3.1 Value and earning activities
Value: 1 token = EGP 1. The annual cap for a highly committed member is approximately 4,000 tokens
(configurable in settings).
Activity

Tokens

Limit

Recorded by

Vespers attendance

15

Weekly

Class Servant (QR)

Meeting attendance by 7 PM

15

Weekly

Class Servant (QR)

Divine Liturgy attendance

15

Weekly

Class Servant (QR)

Bible reading

5–10, depending on
the marathon or daily
quiz

Up to 10 weekly

Automatically by the app

Special meeting participation

5

Unlimited

Scoring Servant

Meeting initiative (welcoming,
verses)

20

Twice monthly

Scoring Servant

Encourage a friend absent for
a month

20 for both

Once monthly

Class Servant (awarded after
the friend actually attends)

Full-month commitment

25

Monthly

Automatic (attended two of
three activities every week of
the month)

Spiritual retreat

50

Quarterly

Scoring Servant

Spiritual conference
attendance

30

Per conference

QR at conference

General surprise competitions

5 per winning team
member

Unlimited

Scoring Servant

Attendance streak

See 3.2

Every 12 weeks

Automatic

3.2 Attendance streak
• A week counts if the member attends at least two of three activities: Vespers, meeting and Divine Liturgy.
• 4 consecutive weeks: 20 tokens.
• 8 weeks: 35 additional tokens.
• 12 weeks: 50 additional tokens, then a new cycle begins.
• Total per cycle: 105 tokens; 420 annually (48 effective weeks).
• Breaking the streak resets the counter to zero without deducting previously earned tokens.

Page 2

TOKEN / APPLICATION REQUIREMENTS

3.3 Annual projection for a highly committed member
Source

Annual tokens

Vespers + meeting + Divine Liturgy (48 × 15 each)

2,160

Bible reading (48 × 10)

480

Monthly commitment (12 × 25)

300

Attendance streak

420

Spiritual retreats (4 × 50)

200

Initiative (10 × 20)

200

Conference, competitions and encourage a friend

Approx. 240

Total

Approx. 4,000

Attendance activities and Bible reading represent approximately 66% of the total, making regular participation
the foundation of the system.

3.4 General rules
• All tokens are recorded in an immutable transaction ledger: date, activity, source, recorded by and status.
Corrections are made through reversal transactions, not deletion.
• An annual cap per member (default 4,000) and monthly caps for additional activities (initiative, encourage a
friend and competitions) prevent members from reaching the cap without regular attendance.
• All values and caps are configurable by the Ministry Coordinator without code changes.

4. Attendance and QR codes
• Each member has a unique QR code, preferably refreshed automatically every 30–60 seconds in the app
to prevent sharing screenshots with others.
• The Coordinator or responsible servant creates an attendance session (Vespers, meeting, Divine Liturgy or
event) with start and end times. Scans are recorded only during an open session.
• Duplicate prevention: a member cannot be recorded twice in the same session.
• Meeting: scan time automatically determines 15 tokens (by 7 PM) or 8 tokens (after 7 PM).
• Manual attendance: a servant can record a member who forgot their phone, with a manual flag and a brief
reason.
• Offline mode: the servant app stores scans locally and submits them when connectivity returns.
• Scan permissions: Class Servants for attendance activities; Scoring Servants for assessed activities.

Page 3

TOKEN / APPLICATION REQUIREMENTS

5. Wallet and redemption
Balance: available and redeemed.

Event redemption
• For any trip, summer retreat or conference, tokens must cover at least 25% of the price and may cover up
to 100%.
• The minimum percentage is configurable per event.

Cash-out
• Once per quarter.
• Minimum of 200 tokens.
• Subject to Coordinator approval. Tokens are reserved upon request and returned if rejected.
• On the redemption screen, trips appear first and cash-out appears last.

Carryover and expiry
• Members may save tokens throughout the year.
• At the end of the ministry year, up to 500 tokens carry forward; the remainder expires.
• Notifications 60 days and 14 days before expiry.
• No token transfers between members.

6. Events and registrations
• Event setup screen (Coordinator): type (trip, summer retreat, conference, seasonal program), title, date,
price, capacity, registration deadline, minimum token percentage (default 25%, configurable per event),
and refund schedule.
• Booking takes place in the app: members choose the number of tokens (at least the event minimum), see
the remaining amount, and the booking date and time are recorded automatically. Cash payment is made
manually outside the app and recorded by the servant.
• Waiting list when capacity is reached.
• Cancellation: one refund schedule applies to both tokens and cash, based on time remaining before the
event and configurable in settings. Example: full refund one month before the event; 25% deduction three
weeks before, and so on.
• Event attendance is recorded by QR and awards applicable tokens (30 for a conference).
• Members can view their events, registration status and payments.
• Booking screen (Servant and Coordinator): list of bookings per event, amounts, payment method (tokens,
cash or both), and booking date and time.

Page 4

TOKEN / APPLICATION REQUIREMENTS

7. Screens
Member
• Home: balance, level and current streak.
• Personal QR code.
• Token history.
• Events and registration.
• Withdrawal request.

Servant
• My Members list: last attendance, tokens and absence status.
• Scanning and session management.
• Follow-up list: absent members or members whose token balance has stopped increasing.
• Follow-up notes per member.
• Class and individual rankings (servants and Coordinator only).
• Event bookings: who booked, amount and payment method (tokens or cash).

Ministry Coordinator
• Budget dashboard.
• Withdrawal requests.
• All classes and servants.
• Events.
• Token and cap settings.
• Reports.

8. Pastoral follow-up and notifications
• Three consecutive weeks of absence: automatic notification to the Class Servant. Four weeks: notify the
Coordinator as well.
• “Follow-up completed” button with a brief note.
• Follow-up is human-led: no automated absence message is sent to the member.
• Member notifications: approved tokens, new event, response to withdrawal or store request, upcoming
expiry, and a gentle reminder when a streak is about to break.

9. Competition and motivation
• Class rankings are visible only to servants and the Coordinator, not members. Rankings use average
tokens per class member rather than totals, to avoid disadvantaging smaller classes.
• Levels: Beginner, Regular, Active and Role Model. Each level has a badge. Thresholds are based on
annual tokens and configurable in settings.
• Individual rankings are also visible only to servants and the Coordinator, not members.

Page 5

TOKEN / APPLICATION REQUIREMENTS

10. Ministry Coordinator dashboard (budget)
• Annual fund budget: expected approximately EGP 200,000, with an approved cap of EGP 300,000
(configurable).
• Indicators: tokens issued, redeemed, outstanding balance (remaining liability), and year-end forecast.
• Alerts at 70% and 90% of the cap.
• As the cap approaches, cash-out may be temporarily suspended while trip redemption continues.
• Review actual costs after the first quarter, with the option to adjust values before members become
accustomed to them.
• Exportable reports: attendance by class, regular attendees, prolonged absences and fund transactions.

11. Security and privacy
• Many members may be minors: collect as little data as possible and do not display personal data publicly.
• Strict role-based permissions; a servant sees only their own class.
• Audit log for every change to tokens or settings.
• Detect unusual patterns, e.g., a servant repeatedly awarding manual tokens to the same member.
• Ability to delete an account and its data.

12. Non-functional requirements
• Arabic RTL interface first, with English support later.
• iOS and Android.
• Support 150–500 users and operate with weak internet connectivity.
• Daily backups and data encryption.

13. Implementation phases
Phase 1 (MVP)
• Accounts and roles.
• QR codes and attendance sessions.
• Token ledger.
• Vespers, meeting and Divine Liturgy attendance.
• Servant screen and follow-up list.

Phase 2
• Assessed activities.
• Attendance streak and monthly commitment.
• Events, registrations and token redemption.

Phase 3
• Cash-out.
• Class rankings and levels.
• Advanced budget dashboard and reports.

Page 6

```

## 2. Arabic version (Token_Requirements_No_Expiry.pdf — machine extraction)

```text
‫توكن — وثيقة متطلبات التطبيق‬

‫توكن — وثيقة متطلبات التطبيق‬

‫اإلصدار ‪ — 1.0‬مسودة للمطور‬

‫‪ .1‬نظرة عامة‬

‫توكن تطبيق موبايل يربط حضور المخدومين ومشاركتهم بنظام توكن‪ .‬التوكن الواحد = ‪ 1‬جنيه‪ .‬التوكن تُصرف في الرحالت‬
‫والمصيف والمؤتمرات أو تُسحب كاش كل ربع سنة بشروط‪ .‬عدد المخدومين المتوقع حوالي ‪.150‬‬

‫األهداف‬

‫• تشجيع المواظبة عىل العشية واالجتماع والقداس وقراءة الكتاب المقدس‪.‬‬
‫• تسهيل تسجيل الحضور بالـ ‪ QR Code‬وتتبعه للخدام‪.‬‬

‫• افتقاد تلقائي‪ :‬الخادم يعرف مين غاب ومين محتاج افتقاد‪.‬‬

‫• إدارة األحداث واالشتراكات (رحالت‪ ،‬مصيف‪ ،‬مؤتمر‪ ،‬موسم) من مكان واحد‪.‬‬

‫مقاييس النجاح‬

‫• نسبة الحضور األسبوعي‪.‬‬

‫• عدد المخدومين النشطين شهريًا‪.‬‬

‫• نسبة حاالت الغياب الطويل التي تم افتقادها خالل أسبوع‪.‬‬
‫• تكلفة الصندوق مقارنة بالميزانية المعتمدة‪.‬‬

‫‪ .2‬األدوار والصالحيات‬
‫الدور‬

‫الصالحيات‬

‫أمين الخدمة‬

‫كل الفصول‪ ،‬اعتماد طلبات السحب‪ ،‬ضبط التوكن والميزانية‪ ،‬إنشاء األحداث‪ ،‬التقارير‬

‫خادم الفصل‬

‫تسجيل حضور فصله بالـ ‪( scan‬العشية‪ ،‬االجتماع‪ ،‬القداس)‪ ،‬رؤية أوالده ورصيد التوكن والغياب‪ ،‬االفتقاد‬

‫خادم الـ ‪Score‬‬

‫تسجيل البنود التقييمية (المبادرة‪ ،‬الخلوة‪ ،‬المسابقات‪ ،‬االجتماع الخاص) عىل مستوى كل الفصول‬

‫مخدوم‬

‫‪ QR‬الخاص به‪ ،‬رصيده وتاريخ التوكن‪ ،‬األحداث واالشتراك فيها‪ ،‬طلب السحب‪ ،‬ترتيب الفصول‬

‫‪ .3‬نظام التوكن‬
‫‪ 3.1‬القيمة والبنود‬

‫القيمة‪ 1 :‬توكن = ‪ 1‬جنيه‪ .‬السقف السنوي للملتزم جدًا حوالي ‪ 4000‬توكن (قابل للضبط من اإلعدادات)‪.‬‬
‫البند‬

‫التوكن‬

‫السقف‬

‫من يسجله‬

‫حضور العشية‬

‫‪15‬‬

‫أسبوع ًيا‬

‫خادم الفصل (‪)QR‬‬

‫حضور االجتماع حتى ‪7‬م‬

‫‪15‬‬

‫أسبوع ًيا‬

‫خادم الفصل (‪)QR‬‬

‫حضور القداس‬

‫‪15‬‬

‫أسبوع ًيا‬

‫خادم الفصل (‪)QR‬‬

‫‪7/1‬‬

‫توكن — وثيقة متطلبات التطبيق‬

‫‪ 5‬إىل ‪ 10‬حسب المارثون أو‬

‫حتى ‪10‬‬

‫‪5‬‬

‫بدون سقف‬

‫خادم الـ ‪Score‬‬

‫‪20‬‬

‫مرتين شهريًا‬

‫خادم الـ ‪Score‬‬

‫شجع صاحبك الغائب من شهر‬

‫‪ 20‬لالتنين‬

‫مرة شهريًا‬

‫خادم الفصل (تُمنح بعد حضور الصاحب‬
‫ً‬
‫فعال)‬

‫االلتزام لمدة شهر كامل‬

‫‪25‬‬

‫شهريًا‬

‫الخلوة‬

‫‪50‬‬

‫ربع سنوي‬

‫خادم الـ ‪Score‬‬

‫حضور المؤتمر الروحي‬

‫‪30‬‬

‫لكل مؤتمر‬

‫‪ QR‬في المؤتمر‬

‫مسابقات عامة (مفاجأة)‬

‫‪ 5‬لكل فرد في الفريق الكسبان‬

‫بدون سقف‬

‫خادم الـ ‪Score‬‬

‫سلسلة الحضور‬

‫انظر ‪3.2‬‬

‫كل ‪ 12‬أسبوع‬

‫تلقائي‬

‫الكتاب المقدس‬
‫المشاركة في االجتماع الخاص‬
‫المبادرة في االجتماع‬
‫(استقبال‪ ،‬آيات)‬

‫مسابقة اليوم‬

‫أسبوع ًيا‬

‫تلقائي من التطبيق‬

‫تلقائي (كل أسابيع الشهر حضر فيها‬
‫اثنين من ثالثة)‬

‫‪ 3.2‬سلسلة الحضور (‪)Streak‬‬

‫• األسبوع يُحتسب في السلسلة إذا حضر المخدوم اثنين عىل األقل من ثالثة‪ :‬العشية‪ ،‬االجتماع‪ ،‬القداس‪.‬‬
‫• عند ‪ 4‬أسابيع متتالية‪ 20 :‬توكن‪.‬‬

‫• عند ‪ 8‬أسابيع‪ 35 :‬توكن إضافية‪.‬‬

‫• عند ‪ 12‬أسبوع‪ 50 :‬توكن إضافية‪ ،‬ثم تبدأ دورة جديدة‪.‬‬

‫• إجمالي الدورة ‪ 105‬توكن‪ ،‬أي ‪ 420‬توكن في السنة (‪ 48‬أسبوع فعلي)‪.‬‬
‫• انقطاع السلسلة يعيد العداد إىل صفر‪ ،‬وال يُخصم توكن تم كسبه‪.‬‬

‫‪ 3.3‬تصور السنة للملتزم ج ً‬
‫دا‬
‫المصدر‬

‫التوكن في السنة‬

‫العشية ‪ +‬االجتماع ‪ +‬القداس (‪ 15 × 48‬لكل بند)‬

‫‪2160‬‬

‫الكتاب المقدس (‪)10 × 48‬‬

‫‪480‬‬

‫االلتزام الشهري (‪)25 × 12‬‬

‫‪300‬‬

‫سلسلة الحضور‬

‫‪420‬‬

‫الخلوة (‪)50 × 4‬‬

‫‪200‬‬

‫المبادرة (‪)20 × 10‬‬

‫‪200‬‬

‫المؤتمر والمسابقات وشجع صاحبك‬

‫حوالي ‪240‬‬

‫اإلجمالي‬

‫حوالي ‪4000‬‬

‫الحضور بأنواعه والكتاب المقدس يمثلون حوالي ‪ %66‬من اإلجمالي‪ ،‬فالمواظبة هي األساس‪.‬‬

‫‪7/2‬‬

‫توكن — وثيقة متطلبات التطبيق‬

‫‪ 3.4‬قواعد عامة‬

‫• كل التوكن تُسجل في دفتر حركات (‪ )Ledger‬غير قابل للتعديل‪ :‬تاريخ‪ ،‬بند‪ ،‬مصدر‪ ،‬من سجلها‪ ،‬حالة‪ .‬التصحيح يتم‬
‫بحركة عكسية وليس بالحذف‪.‬‬

‫• سقف سنوي لكل مخدوم (افتراضي ‪ )4000‬وسقف شهري للبنود اإلضافية (المبادرة‪ ،‬شجع صاحبك‪ ،‬المسابقات)‬
‫حتى ال يصل أحد للسقف بدون مواظبة‪.‬‬

‫• كل القيم والسقوف تُضبط من إعدادات األمين بدون تعديل في الكود‪.‬‬

‫‪ .4‬الحضور و ‪QR Code‬‬

‫• كل مخدوم له ‪ QR‬فريد‪ .‬يُفضل أن يتجدد تلقائ ًيا كل ‪ 30‬إىل ‪ 60‬ثانية داخل التطبيق حتى ال يمكن تمرير لقطة شاشة‬
‫لشخص آخر‪.‬‬

‫• األمين أو الخادم المسؤول ينشئ جلسة حضور (عشية‪ ،‬اجتماع‪ ،‬قداس‪ ،‬حدث) لها وقت بداية ونهاية‪ .‬الـ ‪ scan‬يُسجل‬
‫داخل الجلسة المفتوحة فقط‪.‬‬

‫• منع التكرار‪ :‬مخدوم واحد ال يُسجل مرتين في نفس الجلسة‪.‬‬

‫• االجتماع‪ :‬وقت الـ ‪ scan‬يحدد ‪ 15‬توكن (حتى ‪7‬م) أو ‪ 8‬توكن (بعد ‪7‬م) تلقائ ًيا‪.‬‬

‫• تسجيل يدوي‪ :‬الخادم يقدر يسجل حضور مخدوم نسي موبايله‪ ،‬مع عالمة «يدوي» وسبب مختصر‪.‬‬
‫• وضع عدم االتصال‪ :‬تطبيق الخادم يحفظ الـ ‪ scans‬محل ًيا ويرسلها عند عودة اإلنترنت‪.‬‬

‫• صالحية الـ ‪ :scan‬خادم الفصل لبنود الحضور (العشية‪ ،‬االجتماع‪ ،‬القداس)‪ ،‬وخدام الـ ‪ Score‬للبنود التقييمية‪.‬‬

‫‪ .5‬المحفظة والصرف‬
‫الرصيد‪ :‬متاح‪ ،‬مصروف‪.‬‬

‫الصرف في األحداث‬

‫• أي رحلة أو مصيف أو مؤتمر يجب أن تشارك التوكن فيه بما ال يقل عن ‪ %25‬من السعر‪ ،‬ويمكن تغطية ‪%100‬‬
‫بالتوكن‪.‬‬

‫• النسبة الدنيا قابلة للتعديل لكل حدث‪.‬‬

‫السحب كاش (‪)Cash-out‬‬
‫• مرة واحدة في كل ربع سنة‪.‬‬
‫• حد أدنى ‪ 1000‬توكن‪.‬‬

‫• بموافقة األمين‪ .‬تُحجز التوكن عند الطلب وتُعاد إذا ُرفض‪.‬‬
‫• في شاشة الصرف‪ ،‬الرحالت تظهر ً‬
‫أوال والكاش في آخر القائمة‪.‬‬

‫رﺻﻴﺪ اﻟﺘﻮﻛﻦ‬

‫• رﺻﻴﺪ اﻟﺘﻮﻛﻦ ﺗﺮاﻛﻤﻲ وﻻ ﺗﻨﺘﻬﻲ ﺻﻼﺣﻴﺘﻪ‪.‬‬
‫• ﻳﺤﺘﻔﻆ اﻟﻤﺨﺪوم ﺑﻜﺎﻣﻞ رﺻﻴﺪه دون ﺗﺼﻔﻴﺮ ﻓﻲ ﻧﻬﺎﻳﺔ اﻟﺴﻨﺔ اﻟﺨﺪﻣﻴﺔ‪.‬‬
‫• ﻻ ﺗﺤﻮﻳﻞ ﺗﻮﻛﻦ ﺑﻴﻦ اﻟﻤﺨﺪوﻣﻴﻦ‪.‬‬

‫‪7/3‬‬

‫توكن — وثيقة متطلبات التطبيق‬

‫‪ .6‬األحداث واالشتراكات‬

‫• شاشة إعداد لكل حدث (األمين)‪ :‬النوع (رحلة‪ ،‬مصيف‪ ،‬مؤتمر‪ ،‬موسم)‪ ،‬العنوان‪ ،‬التاريخ‪ ،‬السعر‪ ،‬السعة‪ ،‬آخر موعد‬
‫اشتراك‪ ،‬نسبة التوكن الدنيا (افتراضي ‪ ،%25‬وتُضبط لكل حدث عىل حدة)‪ ،‬وجدول االسترداد‪.‬‬

‫• الحجز يتم من التطبيق‪ :‬المخدوم يختار عدد التوكن (ال يقل عن النسبة الدنيا للحدث) ويظهر المبلغ المتبقي‪ ،‬ويُسجل‬
‫تاريخ الحجز ووقته تلقائ ًيا‪ .‬الدفع النقدي يتم يدويًا خارج التطبيق ويسجله الخادم‪.‬‬

‫• قائمة انتظار عند اكتمال السعة‪.‬‬

‫• اإللغاء‪ :‬يُطبق جدول واحد عىل التوكن والمبلغ النقدي معً ا‪ ،‬حسب المدة المتبقية عىل تاريخ الحدث‪ ،‬ويُضبط من‬
‫ً‬
‫كامال‪ ،‬وقبل ‪ 3‬أسابيع يُخصم ‪ ،%25‬وهكذا‪.‬‬
‫اإلعدادات‪ .‬مثال‪ :‬قبل الحدث بشهر يُرد كل شيء‬
‫• حضور الحدث بالـ ‪ ،QR‬ويمنح التوكن إن ُوجدت (المؤتمر ‪.)30‬‬
‫• المخدوم يرى أحداثه وحالة اشتراكه ومدفوعاته‪.‬‬

‫• شاشة الحجوزات (للخادم واألمين)‪ :‬لكل حدث قائمة بمن حجز وبكام‪ ،‬وهل الدفع بالتوكن أم كاش أم االثنين‪ ،‬وتاريخ‬
‫ووقت الحجز‪.‬‬

‫‪ 6.1‬إعدادات الرحالت — شروط الحضور‬

‫• تطبيق شرط الحضور (‪ :)Apply Attendance Condition‬مفتاح تفعيل أو إلغاء لكل رحلة عىل حدة‪.‬‬

‫• نسبة الحضور (‪ :)Attendance Percentage‬نسبة مستقلة لكل رحلة من ‪ 0‬إىل ‪ ،%100‬تُطبق فقط عند تفعيل‬
‫الشرط‪.‬‬

‫• فترة حساب الحضور (‪ :)Attendance Calculation Period‬شهر أو ‪ 3‬أشهر أو ‪ 6‬أشهر أو فترة مخصصة‪.‬‬

‫• معايير الحضور (‪ :)Attendance Criteria‬اختيار العشية أو االجتماع أو القداس أو مجموعة منها‪ .‬تُحسب النسبة من‬
‫الجلسات المختارة خالل الفترة المحددة‪.‬‬

‫• استثناء الحضور (‪ :)Attendance Exception‬يسمح لألمين باستثناء مخدوم مع تسجيل السبب‪.‬‬

‫‪ 6.2‬توزيع المشاركين وقوائم االنتظار‬

‫• تطبيق حصة الفصل (‪ :)Apply Class Quota‬إمكانية تفعيل أو إلغاء توزيع األماكن عىل الفصول لكل رحلة‪.‬‬
‫• عدد المشاركين (‪ :)Number of Participants‬تحديد عدد األماكن المخصصة لكل فصل في كل رحلة‪.‬‬
‫• التحقق من الحصص (‪ :)Class Quota Validation‬منع تجاوز مجموع الحصص لسعة الرحلة‪.‬‬
‫• قائمة انتظار مستقلة لكل فصل عند تفعيل الحصص‪ ،‬وقائمة عامة عند إلغائها‪.‬‬

‫• إعادة توزيع الحصص (‪ :)Quota Redistribution‬يمكن لألمين إعادة توزيع األماكن المتبقية بين الفصول دون تجاوز‬
‫السعة‪.‬‬

‫• أولوية الحجز (‪ :)Booking Priority‬تحديد أسبقية الحجز أو نسبة الحضور أو رصيد التوكن لكل رحلة‪.‬‬

‫• مهلة الدفع (‪ :)Payment Deadline‬تحديد مهلة لسداد المبلغ المتبقي قبل إلغاء الحجز‪ ،‬مع تطبيق قواعد اإللغاء‬
‫واالسترداد المعتمدة‪.‬‬

‫• الترقية التلقائية من قائمة االنتظار (‪ :)Automatic Waitlist Promotion‬عند إلغاء حجز‪ ،‬يُتاح المكان تلقائ ًيا ألول‬
‫مخدوم مؤهل وفق األولوية والحصة المتاحة‪.‬‬

‫‪ 6.3‬دورة حياة الحجز (‪)Booking Lifecycle‬‬
‫الحالة‬

‫الوصف‬

‫‪Pending Payment‬‬

‫حجز في انتظار الدفع‬

‫‪7/4‬‬

‫توكن — وثيقة متطلبات التطبيق‬

‫‪Partially Paid‬‬

‫تم سداد جزء من المبلغ‬

‫‪Confirmed‬‬

‫تم استيفاء الدفع وتأكيد الحجز‬

‫‪Waitlisted‬‬

‫عىل قائمة االنتظار‬

‫‪Cancelled‬‬

‫تم إلغاء الحجز‬

‫‪Refunded‬‬

‫تم تنفيذ االسترداد المستحق وفق جدول االسترداد‬

‫‪Attended‬‬

‫تم تسجيل حضور الحدث‬

‫‪No Show‬‬

‫حجز مؤكد لم يحضر صاحبه‬

‫تنتقل الحجوزات إىل الحالة المناسبة حسب الدفع أو اإللغاء أو االسترداد أو تسجيل الحضور؛ وال يلزم المرور بحالة الدفع‬
‫الجزئي إذا تم السداد بالكامل‪.‬‬

‫‪ .7‬الشاشات‬
‫المخدوم‬

‫• الرئيسية‪ :‬الرصيد‪ ،‬المستوى‪ ،‬السلسلة الحالية‪.‬‬
‫• ‪ QR‬الخاص به‪.‬‬
‫• سجل التوكن‪.‬‬

‫• األحداث واالشتراك‪.‬‬
‫• طلب السحب‪.‬‬

‫الخادم‬

‫• قائمة أوالدي‪ :‬آخر حضور‪ ،‬التوكن‪ ،‬حالة الغياب‪.‬‬
‫• الـ ‪ scan‬وإدارة الجلسات‪.‬‬

‫• قائمة االفتقاد‪ :‬مين غاب أو رصيد التوكن بتاعه واقف‪.‬‬
‫• مالحظات افتقاد لكل مخدوم‪.‬‬

‫• ترتيب الفصول واألفراد (للخدام واألمين فقط)‪.‬‬

‫• حجوزات األحداث‪ :‬من حجز وبكام وطريقة الدفع (توكن أو كاش)‪.‬‬

‫األمين‬

‫• لوحة الميزانية‪.‬‬

‫• طلبات السحب‪.‬‬

‫• كل الفصول والخدام‪.‬‬
‫• األحداث‪.‬‬

‫• إعدادات التوكن والسقوف‪.‬‬
‫• التقارير‪.‬‬

‫‪7/5‬‬

‫توكن — وثيقة متطلبات التطبيق‬

‫‪ .8‬االفتقاد واإلشعارات‬

‫• غياب ‪ 3‬أسابيع متتالية‪ :‬إشعار تلقائي لخادم الفصل‪ .‬غياب ‪ 4‬أسابيع‪ :‬إشعار لألمين ً‬
‫أيضا‪.‬‬
‫• زر «تم االفتقاد» مع مالحظة قصيرة‪.‬‬

‫• االفتقاد بشري‪ :‬ال تُرسل للمخدوم نفسه رسالة غياب آلية‪.‬‬
‫• إﺷﻌﺎرات ﻟﻠﻤﺨﺪوم‪ :‬ﺗﻮﻛﻦ ﻣﻌﺘﻤﺪة‪ ،‬ﺣﺪث ﺟﺪﻳﺪ‪ ،‬رد ﻋﲆ ﻃﻠﺐ اﻟﺴﺤﺐ أو اﻟﻄﻠﺐ ﻣﻦ اﻟـ ‪ ،store‬ﺗﻨﺒﻴﻪ ﻟﻄﻴﻒ ﻋﻨﺪ‬
‫اﻗﺘﺮاب اﻧﻘﻄﺎع اﻟﺴﻠﺴﻠﺔ‪.‬‬

‫‪ .9‬المنافسة والتحفيز‬

‫• ترتيب الفصول يظهر في نسخة الخادم واألمين فقط (ال يراه المخدوم)‪ ،‬ويُحسب بمتوسط التوكن لكل فرد في الفصل‬
‫وليس بالمجموع‪ ،‬حتى ال يظلم حجم الفصل‪.‬‬

‫• المستويات‪ :‬مبتدئ‪ ،‬مواظب‪ ،‬نشيط‪ ،‬قدوة‪ .‬لكل مستوى شارة‪ .‬العتبات تعتمد عىل توكن السنة وتُضبط من‬
‫اإلعدادات‪.‬‬

‫• ترتيب األفراد يظهر ً‬
‫أيضا في نسخة الخادم واألمين فقط‪ ،‬وال يراه المخدوم‪.‬‬

‫‪ .10‬لوحة األمين (الميزانية)‬

‫• ميزانية الصندوق السنوية‪ :‬المتوقع حوالي ‪ 200,000‬جنيه‪ ،‬والسقف المعتمد ‪ 300,000‬جنيه (قابلة للتعديل)‪.‬‬
‫• مؤشرات‪ :‬التوكن الصادرة‪ ،‬المصروفة‪ ،‬الرصيد غير المصروف (االلتزام المتبقي)‪ ،‬توقع نهاية السنة‪.‬‬
‫• تنبيه عند الوصول إىل ‪ %70‬ثم ‪ %90‬من السقف‪.‬‬

‫• عند اقتراب السقف يمكن إيقاف السحب الكاش مؤقتًا مع استمرار الصرف في الرحالت‪.‬‬

‫• مراجعة التكلفة الفعلية بعد أول ربع سنة‪ ،‬مع إمكانية تعديل القيم قبل أن يتعود المخدومون عليها‪.‬‬
‫• تقارير قابلة للتصدير‪ :‬حضور حسب الفصل‪ ،‬المواظبون‪ ،‬الغياب الطويل‪ ،‬حركة الصندوق‪.‬‬

‫‪ .11‬األمان والخصوصية‬

‫• كثير من المخدومين قد يكونون ُق ّصرًا‪ :‬جمع أقل قدر ممكن من البيانات‪ ،‬وعدم عرض بيانات شخصية علنًا‪.‬‬
‫• صالحيات صارمة حسب الدور‪ ،‬والخادم يرى فصله فقط‪.‬‬

‫• سجل تدقيق (‪ )Audit log‬لكل تعديل في التوكن أو اإلعدادات‪.‬‬

‫• كشف أنماط غير طبيعية‪ً :‬‬
‫مثال خادم يمنح نفس المخدوم توكن يدوية باستمرار‪.‬‬
‫• إمكانية حذف الحساب وبياناته‪.‬‬

‫‪ .12‬متطلبات غير وظيفية‬

‫• واجهة عربية ‪ً RTL‬‬
‫أوال‪ ،‬مع دعم اإلنجليزية الح ًقا‪.‬‬
‫• ‪ iOS‬و ‪.Android‬‬

‫• تحمل من ‪ 150‬إىل ‪ 500‬مستخدم‪ ،‬وتعمل مع إنترنت ضعيف‪.‬‬
‫• نسخ احتياطي يومي وتشفير للبيانات‪.‬‬

‫‪7/6‬‬

‫توكن — وثيقة متطلبات التطبيق‬

‫‪ .13‬مراحل التنفيذ‬
‫المرحلة ‪)MVP( 1‬‬

‫• الحسابات واألدوار‪.‬‬

‫• ‪ QR‬وجلسات الحضور‪.‬‬
‫• دفتر التوكن‪.‬‬

‫• حضور العشية واالجتماع والقداس‪.‬‬
‫• شاشة الخادم وقائمة االفتقاد‪.‬‬

‫المرحلة ‪2‬‬

‫• البنود التقييمية‪.‬‬

‫• السلسلة وااللتزام الشهري‪.‬‬

‫• األحداث واالشتراكات والصرف بالتوكن‪.‬‬

‫المرحلة ‪3‬‬

‫• السحب الكاش‪.‬‬

‫• ترتيب الفصول والمستويات‪.‬‬

‫• لوحة الميزانية المتقدمة والتقارير‪.‬‬

‫‪7/7‬‬

```

## 3. Earlier draft «طايو» (historical, superseded by the token version — machine extraction)

<details><summary>Show the earlier draft</summary>

```text
‫طايو — وثيقة متطلبات التطبيق‬

‫طايو — وثيقة متطلبات التطبيق‬
‫الإصدار ‪ — 1.0‬مسودة للمطور‬

‫نظرة عامة ‪1.‬‬
‫طايو تطبيق موبايل يربط حضور المخدومين ومشاركتهم بنظام نقط‪ .‬النقطة الواحدة = ‪ 1‬جنيه‪ .‬النقط‬
‫ُتصرف في الرحالت والمصيف والمؤتمرات أو ُتسحب كاش كل ربع سنة بشروط‪ .‬عدد المخدومين المتوقع‬
‫‪.‬حوالي ‪150‬‬
‫الأهداف‬
‫‪.‬تشجيع المواظبة على العشية واالجتماع والقداس وقراءة الكتاب المقدس‬
‫‪.‬وتتبعه للخدام ‪ QR Code‬تسهيل تسجيل الحضور بالـ‬
‫‪.‬افتقاد تلقائي‪ :‬الخادم يعرف مين غاب ومين محتاج افتقاد‬
‫‪.‬إدارة الأحداث واالشتراكات (رحالت‪ ،‬مصيف‪ ،‬مؤتمر‪ ،‬موسم) من مكان واحد‬
‫مقاييس النجاح‬
‫‪.‬نسبة الحضور الأسبوعي‬
‫‪.‬عدد المخدومين النشطين شهريًا‬
‫‪.‬نسبة حاالت الغياب الطويل التي تم افتقادها خالل أسبوع‬
‫‪.‬تكلفة الصندوق مقارنة بالميزانية المعتمدة‬

‫الأدوار والصالحيات ‪2.‬‬

‫‪Page 1 of 7‬‬

‫الصالحيات‬

‫الدور‬

‫كل الفصول‪ ،‬اعتماد طلبات السحب‪ ،‬ضبط النقط والميزانية‪،‬‬
‫إنشاء الأحداث‪ ،‬التقارير‬

‫أمين الخدمة‬

‫‪)،‬العشية‪ ،‬االجتماع‪ ،‬القداس( ‪ scan‬تسجيل حضور فصله بالـ‬
‫رؤية أوالده ونقطهم وغيابهم‪ ،‬االفتقاد‬

‫خادم الفصل‬

‫تسجيل البنود التقييمية (المبادرة‪ ،‬الخلوة‪ ،‬المسابقات‪،‬‬
‫االجتماع الخاص) على مستوى كل الفصول‬

‫‪ Score‬خادم الـ‬

‫الخاص به‪ ،‬رصيده وتاريخ نقطه‪ ،‬الأحداث واالشتراك فيها‪QR ،‬‬
‫طلب السحب‪ ،‬ترتيب الفصول‬

‫مخدوم‬

‫طايو — وثيقة متطلبات التطبيق‬

‫نظام النقط ‪3.‬‬
‫القيمة والبنود ‪3.1‬‬
‫‪.‬القيمة‪ 1 :‬نقطة = ‪ 1‬جنيه‪ .‬السقف السنوي للملتزم جدًا حوالي ‪ 4000‬نقطة (قابل للضبط من الإعدادات)‬
‫من يسجله‬

‫السقف‬

‫النقط‬

‫البند‬

‫)‪ (QR‬خادم الفصل‬

‫أسبوعيًا‬

‫‪15‬‬

‫حضور العشية‬

‫)‪ (QR‬خادم الفصل‬

‫أسبوعيًا‬

‫‪15‬‬

‫حضور االجتماع حتى ‪7‬م‬

‫)‪ (QR‬خادم الفصل‬

‫أسبوعيًا‬

‫‪15‬‬

‫حضور القداس‬

‫تلقائي من التطبيق‬

‫حتى ‪10‬‬
‫أسبوعيًا‬

‫إلى ‪ 10‬حسب المارثون أو ‪5‬‬
‫مسابقة اليوم‬

‫الكتاب المقدس‬

‫‪ Score‬خادم الـ‬

‫بدون سقف‬

‫‪5‬‬

‫المشاركة في االجتماع‬
‫الخاص‬

‫‪ Score‬خادم الـ‬

‫مرتين‬
‫شهريًا‬

‫‪20‬‬

‫المبادرة في االجتماع‬
‫(استقبال‪ ،‬آيات)‬

‫خادم الفصل (ُتمنح بعد حضور‬
‫الصاحب فعًال)‬

‫مرة شهريًا‬

‫لالتنين ‪20‬‬

‫شجع صاحبك الغائب من‬
‫شهر‬

‫تلقائي (كل أسابيع الشهر حضر‬
‫فيها اثنين من ثالثة)‬

‫شهريًا‬

‫‪25‬‬

‫االلتزام لمدة شهر كامل‬

‫‪ Score‬خادم الـ‬

‫ربع سنوي‬

‫‪50‬‬

‫الخلوة‬

‫في المؤتمر ‪QR‬‬

‫لكل مؤتمر‬

‫‪30‬‬

‫حضور المؤتمر الروحي‬

‫‪ Score‬خادم الـ‬

‫بدون سقف‬

‫لكل فرد في الفريق ‪5‬‬
‫الكسبان‬

‫مسابقات عامة (مفاجأة)‬

‫تلقائي‬

‫كل ‪12‬‬
‫أسبوع‬

‫انظر ‪3.2‬‬

‫سلسلة الحضور‬

‫)‪ (Streak‬سلسلة الحضور ‪3.2‬‬
‫‪.‬الأسبوع ُيحتسب في السلسلة إذا حضر المخدوم اثنين على الأقل من ثالثة‪ :‬العشية‪ ،‬االجتماع‪ ،‬القداس‬
‫‪.‬عند ‪ 4‬أسابيع متتالية‪ 20 :‬نقطة‬
‫‪.‬عند ‪ 8‬أسابيع‪ 35 :‬نقطة إضافية‬
‫‪.‬عند ‪ 12‬أسبوع‪ 50 :‬نقطة إضافية‪ ،‬ثم تبدأ دورة جديدة‬
‫‪.‬إجمالي الدورة ‪ 105‬نقطة‪ ،‬أي ‪ 420‬نقطة في السنة (‪ 48‬أسبوع فعلي)‬
‫‪.‬انقطاع السلسلة يعيد العّداد إلى صفر‪ ،‬وال ُتخصم نقط تم كسبها‬

‫ًا‬
‫‪Page 2 of 7‬‬

‫طايو — وثيقة متطلبات التطبيق‬

‫تصور السنة للملتزم جدًا ‪3.3‬‬
‫النقط في السنة‬

‫المصدر‬

‫‪2160‬‬

‫العشية ‪ +‬االجتماع ‪ +‬القداس (‪ 48 × 15‬لكل بند)‬

‫‪480‬‬

‫الكتاب المقدس (‪)48 × 10‬‬

‫‪300‬‬

‫االلتزام الشهري (‪)12 × 25‬‬

‫‪420‬‬

‫سلسلة الحضور‬

‫‪200‬‬

‫الخلوة (‪)4 × 50‬‬

‫‪200‬‬

‫المبادرة (‪)10 × 20‬‬

‫حوالي ‪240‬‬

‫المؤتمر والمسابقات وشجع صاحبك‬

‫حوالي ‪4000‬‬

‫الإجمالي‬

‫‪.‬الحضور بأنواعه والكتاب المقدس يمثلون حوالي ‪ %66‬من الإجمالي‪ ،‬فالمواظبة هي الأساس‬

‫قواعد عامة ‪3.4‬‬
‫غير قابل للتعديل‪ :‬تاريخ‪ ،‬بند‪ ،‬مصدر‪ ،‬من سجلها‪ ،‬حالة‪ (Ledger) .‬كل النقط ُتسجل في دفتر حركات‬
‫‪.‬التصحيح يتم بحركة عكسية وليس بالحذف‬
‫سقف سنوي لكل مخدوم (افتراضي ‪ )4000‬وسقف شهري للبنود الإضافية (المبادرة‪ ،‬شجع صاحبك‪،‬‬
‫‪.‬المسابقات) حتى ال يصل أحد للسقف بدون مواظبة‬
‫‪.‬كل القيم والسقوف ُتضبط من إعدادات الأمين بدون تعديل في الكود‬

‫‪ QR Code‬الحضور و ‪4.‬‬
‫فريد‪ُ .‬يفضل أن يتجدد تلقائيًا كل ‪ 30‬إلى ‪ 60‬ثانية داخل التطبيق حتى ال يمكن تمرير ‪ QR‬كل مخدوم له‬
‫‪.‬لقطة شاشة لشخص آخر‬
‫الأمين أو الخادم المسؤول ينشئ جلسة حضور (عشية‪ ،‬اجتماع‪ ،‬قداس‪ ،‬حدث) لها وقت بداية ونهاية‪ .‬الـ‬
‫‪ُ.‬يسجل داخل الجلسة المفتوحة فقط ‪scan‬‬
‫‪.‬منع التكرار‪ :‬مخدوم واحد ال ُيسجل مرتين في نفس الجلسة‬
‫‪.‬يحدد ‪ 15‬نقطة (حتى ‪7‬م) أو ‪ 8‬نقاط (بعد ‪7‬م) تلقائيًا ‪ scan‬االجتماع‪ :‬وقت الـ‬
‫‪.‬تسجيل يدوي‪ :‬الخادم يقدر يسجل حضور مخدوم نسي موبايله‪ ،‬مع عالمة «يدوي» وسبب مختصر‬
‫‪.‬محليًا ويرسلها عند عودة الإنترنت ‪ scans‬وضع عدم االتصال‪ :‬تطبيق الخادم يحفظ الـ‬
‫للبنود ‪ Score‬خادم الفصل لبنود الحضور (العشية‪ ،‬االجتماع‪ ،‬القداس)‪ ،‬وخدام الـ ‪ scan:‬صالحية الـ‬
‫‪.‬التقييمية‬

‫‪Page 3 of 7‬‬

‫طايو — وثيقة متطلبات التطبيق‬

‫المحفظة والصرف ‪5.‬‬
‫‪.‬الرصيد‪ :‬متاح‪ ،‬مصروف‬
‫الصرف في الأحداث‬
‫أي رحلة أو مصيف أو مؤتمر يجب أن تشارك النقط فيه بما ال يقل عن ‪ %25‬من السعر‪ ،‬ويمكن تغطية‬
‫‪ %100.‬بالنقط‬
‫‪.‬النسبة الدنيا قابلة للتعديل لكل حدث‬
‫)‪ (Cash-out‬السحب كاش‬
‫‪.‬مرة واحدة في كل ربع سنة‬
‫‪.‬حد أدنى ‪ 200‬نقطة‬
‫‪.‬بموافقة الأمين‪ُ .‬تحجز النقط عند الطلب وُتعاد إذا ُر فض‬
‫‪.‬في شاشة الصرف‪ ،‬الرحالت تظهر أوًال والكاش في آخر القائمة‬
‫الترحيل والصالحية‬
‫‪.‬يمكن للمخدوم ادخار نقطه طوال السنة‬
‫‪.‬في نهاية السنة الخدمية ُيرَّح ل حد أقصى ‪ 500‬نقطة‪ ،‬والباقي ينتهي‬
‫‪.‬إشعار قبل االنتهاء بـ ‪ 60‬يومًا ثم ‪ 14‬يومًا‬
‫‪.‬ال تحويل نقط بين المخدومين‬

‫الأحداث واالشتراكات ‪6.‬‬
‫شاشة إعداد لكل حدث (الأمين)‪ :‬النوع (رحلة‪ ،‬مصيف‪ ،‬مؤتمر‪ ،‬موسم)‪ ،‬العنوان‪ ،‬التاريخ‪ ،‬السعر‪ ،‬السعة‪،‬‬
‫‪.‬آخر موعد اشتراك‪ ،‬نسبة النقط الدنيا (افتراضي ‪ ،%25‬وُتضبط لكل حدث على حدة)‪ ،‬وجدول االسترداد‬
‫الحجز يتم من التطبيق‪ :‬المخدوم يختار عدد النقط (ال يقل عن النسبة الدنيا للحدث) ويظهر المبلغ‬
‫‪.‬المتبقي‪ ،‬وُيسَّج ل تاريخ الحجز ووقته تلقائيًا‪ .‬الدفع النقدي يتم يدويًا خارج التطبيق ويسجله الخادم‬
‫‪.‬قائمة انتظار عند اكتمال السعة‬
‫الإلغاء‪ُ :‬يطَّبق جدول واحد على النقط والمبلغ النقدي معًا‪ ،‬حسب المدة المتبقية على تاريخ الحدث‪،‬‬
‫‪.‬وُيضبط من الإعدادات‪ .‬مثال‪ :‬قبل الحدث بشهر ُيرد كل شيء كامًال‪ ،‬وقبل ‪ 3‬أسابيع ُيخصم ‪ ،%25‬وهكذا‬
‫‪.‬ويمنح نقطه إن ُوجدت (المؤتمر ‪ QR، )30‬حضور الحدث بالـ‬
‫‪.‬المخدوم يرى أحداثه وحالة اشتراكه ومدفوعاته‬
‫شاشة الحجوزات (للخادم والأمين)‪ :‬لكل حدث قائمة بمن حجز وبكام‪ ،‬وهل الدفع بالنقط أم كاش أم‬
‫‪.‬االثنين‪ ،‬وتاريخ ووقت الحجز‬

‫الشاشات ‪7.‬‬
‫المخدوم‬
‫‪.‬الرئيسية‪ :‬الرصيد‪ ،‬المستوى‪ ،‬السلسلة الحالية‬

‫‪Page 4 of 7‬‬

‫طايو — وثيقة متطلبات التطبيق‬

‫‪.‬الخاص به ‪QR‬‬
‫‪.‬سجل النقط‬
‫‪.‬الأحداث واالشتراك‬
‫‪.‬طلب السحب‬
‫الخادم‬
‫‪.‬قائمة أوالدي‪ :‬آخر حضور‪ ،‬النقط‪ ،‬حالة الغياب‬
‫‪.‬وإدارة الجلسات ‪ scan‬الـ‬
‫‪.‬قائمة االفتقاد‪ :‬مين غاب أو نقطه واقفة‬
‫‪.‬مالحظات افتقاد لكل مخدوم‬
‫‪.‬ترتيب الفصول والأفراد (للخدام والأمين فقط)‬
‫‪.‬حجوزات الأحداث‪ :‬من حجز وبكام وطريقة الدفع (نقط أو كاش)‬
‫الأمين‬
‫‪.‬لوحة الميزانية‬
‫‪.‬طلبات السحب‬
‫‪.‬كل الفصول والخدام‬
‫‪.‬الأحداث‬
‫‪.‬إعدادات النقط والسقوف‬
‫‪.‬التقارير‬

‫االفتقاد والإشعارات ‪8.‬‬
‫‪.‬غياب ‪ 3‬أسابيع متتالية‪ :‬إشعار تلقائي لخادم الفصل‪ .‬غياب ‪ 4‬أسابيع‪ :‬إشعار للأمين أيضًا‬
‫‪.‬زر «تم االفتقاد» مع مالحظة قصيرة‬
‫‪.‬االفتقاد بشري‪ :‬ال ُترسل للمخدوم نفسه رسالة غياب آلية‬
‫اقتراب ‪ store،‬إشعارات للمخدوم‪ :‬نقط معتمدة‪ ،‬حدث جديد‪ ،‬رد على طلب السحب أو الطلب من الـ‬
‫‪.‬انتهاء الصالحية‪ ،‬تنبيه لطيف عند اقتراب انقطاع السلسلة‬

‫المنافسة والتحفيز ‪9.‬‬
‫ترتيب الفصول يظهر في نسخة الخادم والأمين فقط (ال يراه المخدوم)‪ ،‬وُيحسب بمتوسط النقط لكل‬
‫‪.‬فرد في الفصل وليس بالمجموع‪ ،‬حتى ال يظلم حجم الفصل‬
‫المستويات‪ :‬مبتدئ‪ ،‬مواظب‪ ،‬نشيط‪ ،‬قدوة‪ .‬لكل مستوى شارة‪ .‬العتبات تعتمد على نقط السنة وُتضبط‬
‫‪.‬من الإعدادات‬
‫‪.‬ترتيب الأفراد يظهر أيضًا في نسخة الخادم والأمين فقط‪ ،‬وال يراه المخدوم‬

‫أ‬
‫‪Page 5 of 7‬‬

‫طايو — وثيقة متطلبات التطبيق‬

‫لوحة الأمين (الميزانية) ‪10.‬‬
‫ميزانية الصندوق السنوية‪ :‬المتوقع حوالي ‪ 200,000‬جنيه‪ ،‬والسقف المعتمد ‪ 300,000‬جنيه (قابلة‬
‫‪.‬للتعديل)‬
‫‪.‬مؤشرات‪ :‬النقط الصادرة‪ ،‬المصروفة‪ ،‬الرصيد غير المصروف (االلتزام المتبقي)‪ ،‬توقع نهاية السنة‬
‫‪.‬تنبيه عند الوصول إلى ‪ %70‬ثم ‪ %90‬من السقف‬
‫‪.‬عند اقتراب السقف يمكن إيقاف السحب الكاش مؤقتًا مع استمرار الصرف في الرحالت‬
‫‪.‬مراجعة التكلفة الفعلية بعد أول ربع سنة‪ ،‬مع إمكانية تعديل القيم قبل أن يتعود المخدومون عليها‬
‫‪.‬تقارير قابلة للتصدير‪ :‬حضور حسب الفصل‪ ،‬المواظبون‪ ،‬الغياب الطويل‪ ،‬حركة الصندوق‬

‫الأمان والخصوصية ‪11.‬‬
‫كثير من المخدومين قد يكونون ُقّصرًا‪ :‬جمع أقل قدر ممكن من البيانات‪ ،‬وعدم عرض بيانات شخصية‬
‫‪.‬علنًا‬
‫‪.‬صالحيات صارمة حسب الدور‪ ،‬والخادم يرى فصله فقط‬
‫‪.‬لكل تعديل في النقط أو الإعدادات )‪ (Audit log‬سجل تدقيق‬
‫‪.‬كشف أنماط غير طبيعية‪ :‬مثًال خادم يمنح نفس المخدوم نقطًا يدوية باستمرار‬
‫‪.‬إمكانية حذف الحساب وبياناته‬

‫متطلبات غير وظيفية ‪12.‬‬
‫‪.‬أوًال‪ ،‬مع دعم الإنجليزية الحقًا ‪ RTL‬واجهة عربية‬
‫‪Android.‬و ‪iOS‬‬
‫‪.‬تحمل من ‪ 150‬إلى ‪ 500‬مستخدم‪ ،‬وتعمل مع إنترنت ضعيف‬
‫‪.‬نسخ احتياطي يومي وتشفير للبيانات‬

‫مراحل التنفيذ ‪13.‬‬
‫)‪ (MVP‬المرحلة ‪1‬‬
‫‪.‬الحسابات والأدوار‬
‫‪.‬وجلسات الحضور ‪QR‬‬
‫‪.‬دفتر النقط‬
‫‪.‬حضور العشية واالجتماع والقداس‬
‫‪.‬شاشة الخادم وقائمة االفتقاد‬
‫المرحلة ‪2‬‬
‫‪.‬البنود التقييمية‬

‫‪Page 6 of 7‬‬

‫طايو — وثيقة متطلبات التطبيق‬

‫‪.‬السلسلة وااللتزام الشهري‬
‫‪.‬الأحداث واالشتراكات والصرف بالنقط‬
‫المرحلة ‪3‬‬
‫‪.‬السحب الكاش‬
‫‪.‬ترتيب الفصول والمستويات‬
‫‪.‬لوحة الميزانية المتقدمة والتقارير‬

‫‪Page 7 of 7‬‬

```

</details>
