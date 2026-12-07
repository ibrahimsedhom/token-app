# Settings Matrix — TOKEN 0.14.1 (§100, §101)

Two settings screens exist:

- **الإعدادات** (`a-rules`, permission `rules.configure`) — token values, caps, attendance, booking, payment, notification texts and features (earlier releases). Family admins see their family's allowed overrides only.
- **إعدادات التشغيل والبيانات** (`k-settings`, new in 0.14.0) — the ten sections required by §100 of the original addendum. Viewing needs `rules.configure`; **saving and reset are General-Admin only** (church-wide settings). The store refuses any other account (accept_v14 ST8).

Every `k-settings` value has: an Arabic description, a default value (shown next to any changed value), edit, save (with a confirmation listing old → new), cancel (restores the saved value), validation (Arabic messages, save disabled while invalid), a live preview line, loading (asynchronous save), error and success toasts, permission enforcement, an audit entry for each save and reset, and **reset to default** per section. No API key or infrastructure secret is stored or shown.

| Section | Setting | Default | Validation | Where it takes effect | Tests |
|---|---|---|---|---|---|
| العناوين والمواقع | Required address fields | governorate, city, district, street | at least one field | address save (members, servants) | ST2–ST3, AD4 |
| | Coordinates optional | on | — | address save; form hint | AD3 |
| | Who sees a member's home address | class servants with `members.address` | — | address card, visit screen, visit actions | AD7 |
| خرائط Google | Pasting map links allowed | on | — | address form, location picker | LC2 |
| | Current location (with permission) | on | — | location picker | LC3 |
| | Governorate → district lists | الجيزة / القاهرة / القليوبية (fictional demo lists) | no empty names or lists | address form suggestions | AD1 |
| إعدادات البيانات والاستيراد | Allowed import sources | existing database, CSV, JSON | at least one | data centre source choice (members and organisational import) | IM1 |
| | Duplicate policy default | skip | — | member import review | — |
| | Update existing by legacy code | on | — | member import review | — |
| إنشاء الحسابات الجماعي | Username pattern | tk + number | — | provisioning and preview | UN1–UN2 |
| | Prefix | tk | lowercase a–z, ≤ 6 | provisioning | — |
| دعوات تفعيل الحسابات | Activation link validity (hours) | 72 (shared with account security) | 1–168 | new activation links | ST4–ST6, UN3 |
| | Max resends | 3 | 0–10 | invitation sending | WA4 |
| | Cooldown between sends (hours) | 1 | 0–72 | invitation sending (duplicate prevention) | WA4 |
| إعدادات الواتساب | Country code | +20 | `+` and digits | wa.me share links, preview | — |
| | Recorded consent | **always required (D64) — not a setting**; no role can switch it off | — | every WhatsApp path | v141 CN19 |
| | Default recipient | guardian | — | invitation recipient | WA3 |
| قوالب الرسائل | Only the General Admin edits approved templates | on | — | template editing | WA10 |
| الإشعارات الفورية | Categories on by default | all categories | — | notification preferences of users who have not chosen | ST9 |
| | Lock-screen preview | hidden details | — | lock-screen simulation | ST9 |
| | Sound by default | on | — | notification preferences | ST9 |
| إعدادات الأجهزة | Max devices per account | 3 | 1–10 | device registration | ST10 |
| | Logout revokes notifications | on | — | device logout | — |
| إصدارات التطبيق والتحديثات | Optional update applied | at a safe moment | — | update screen | — |
| | Check interval (hours) | 12 | 1–168 | production scheduling (documented) | — |
| | Minimum supported version | 0.12.0 | x.y.z | release management summary | RL2 |

Export permissions stay individual permissions (`export.data`, `export.sensitive`, `data.import` for JSON per D61), managed in «صلاحيات الأفراد»; guardian photo consent stays in the church privacy settings (`a-rules`).
