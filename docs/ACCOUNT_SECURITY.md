# Account Security — TOKEN 0.14.0 (prototype)

> **Read this first.** Everything here runs in the browser on demonstration data. It is a *simulation* of the
> account flows. It is not authentication. Passwords are stored in browser storage in the clear because there is no
> server. The production system must hash passwords on the server, issue its own session tokens and never return a
> password to any screen. Nothing in this document is final until the Product Owner approves it.

Source: `app/src/store-accounts.ts`, `app/src/screens/accounts.tsx`, `app/src/engine/authz.ts`, `app/src/engine/perm.ts`.
Tests: `test/accept_v11.py` (AC1–AC34, FN15–FN16, PR3).

## 1. What the account centre does

| Capability | Screen | Permission |
|---|---|---|
| List accounts in my scope with status (activated, invited, no invitation, suspended, staff) | إدارة الحسابات | `accounts.view` |
| Create an activation invitation (or reissue it, which revokes the old link) | ملف الحساب | `accounts.invite.create` |
| Resend (simulated), share (copy / WhatsApp link), revoke a link | ملف الحساب | `accounts.invite.resend`, `accounts.invite.share`, `accounts.invite.revoke` |
| Issue a password reset link | ملف الحساب | `accounts.password.reset.issue` |
| Request a reset from the responsible admin | ملف الحساب | `accounts.password.reset.request` |
| Suspend / reactivate | ملف الحساب | `accounts.suspend`, `accounts.reactivate` |
| End all sessions | ملف الحساب | `accounts.sessions.revoke` |
| Security settings (validity, rate limit, session revocation) | إعدادات الأمان | General Admin only |
| Recovery for privileged accounts | ملف الحساب | `accounts.recovery.privileged` (protected) |
| Account deletion review | طلبات الحذف | `accounts.delete.review` |
| Bulk provisioning (usernames + activation links) | تجهيز بالجملة | `accounts.bulk.provision`, `accounts.bulk.invite` |

Each action is checked by the central `authorize()` engine **with the target account as the resource**. A servant
can only act inside their class and a family admin inside their family.

## 2. Links

- Every link is unique: 18 characters from the browser's cryptographic random generator (`crypto.getRandomValues`).
- A link has one **purpose**: `activation` or `reset`. Opening an activation link on the reset screen (or the other
  way round) is refused with «الرابط ده لغرض تاني».
- Validity: activation **72 hours**, reset **30 minutes** (proposed defaults D24/D25, configurable).
- **Single use.** Using a link marks it used and revokes every other live link of the same purpose for that account.
- **Reissue** revokes the previous link at once.
- Statuses: created → sent / failed (simulated) → used, or expired / revoked.
- Link domain is fixed (`https://token-church.example/activate#…` and `/reset#…` in the demo). The app never builds a
  link from user input, so arbitrary reset domains are impossible.
- Recovery links never appear in ordinary reports, exports, audit descriptions or notification previews. Exports
  carry only status metadata (date, person, purpose, status, expiry).

Link screen results: invalid, wrong purpose, used, revoked, expired, account suspended, activation completed,
password changed. Each has its own message and next step.

## 3. Passwords

- No screen ever shows an existing password. Admins cannot view or retrieve one.
- New password: at least 8 characters with letters and digits, typed twice.
- Changing your own password needs the current one.
- After a reset: other sessions are ended (default on), the owner gets a notification, and the user is **not**
  signed in automatically. If the reset was for the account currently open on the device, the device signs out.
- Bulk actions never reset an existing password and never reactivate a suspended account.

## 4. Who can recover whom

| Actor | Member in own class | Member elsewhere in own family | Member in another family | Servant | Family admin | General Admin |
|---|---|---|---|---|---|---|
| Ordinary servant | request only | — | — | — | — | — |
| Class admin (from structure) | issue | — | — | — | — | — |
| Family admin | issue | issue | — | issue (own family) | — | — |
| General Admin | issue | issue | issue | issue | issue | see U5 |

Privileged accounts (admins, financial delegates, anyone holding financial permissions) need
`accounts.recovery.privileged`, which only the General Admin holds by default. Self-service «نسيت كلمة السر» for a
privileged account only notifies the General Admin.

## 5. Self-service «نسيت كلمة السر»

- Same response for every username («لو الاسم ده لحساب مفعّل، هيوصل رابط…»), so the screen doesn't reveal which accounts exist.
- At most 3 requests per hour per account (configurable 1–10).
- The demo delivers the link to «الرسائل التجريبية» (a simulated inbox) instead of a real SMS/WhatsApp.

## 6. WhatsApp communication

Templates for activation and reset use these variables: member first name, family, church, link, username and expiry. The app opens a
`wa.me` link with the message. **Opening WhatsApp is not proof of delivery.** The status stays "shared"
until a real WhatsApp Business integration reports delivery (production-only).

## 7. Suspension, sessions and devices

Suspension revokes live links and ends sessions. Balance and history stay. A suspended user sees «الحساب ده
متوقف — موقوف من المسؤول». The last active General Admin can't be suspended. The device list shows simulated devices
and lets the owner or an authorized admin end sessions.

## 8. Account deletion

A member asks from their profile with a reason. The request goes to the admin of their family, found from the
structure (not a fixed user). The reviewer approves or rejects with a note. Closing an approved account:

- is refused while bookings, withdrawals or reserved tokens are open;
- anonymizes personal data (name → «حساب مغلق …», username, password, phones, guardian, address, photo);
- keeps every ledger entry and the audit history;
- **does not forfeit the balance**. The settlement policy is unresolved (U1).

## 9. Production requirements (not in the prototype)

- Server-side password hashing (a modern adaptive hash), rate limiting and lockout.
- Signed, server-stored, single-use tokens with server time.
- Real session tokens bound to devices, with server-side revocation.
- Delivery through WhatsApp Business / SMS providers with delivery reports.
- Audit storage that admins can't edit.
- Recovery procedure for the General Admin (U5).

## 0.14.0

- Activation-link validity is one value shared by «أمان الحسابات» and the settings centre section «دعوات تفعيل الحسابات» (accept_v14 ST6, UN3).
- Resend policy (max resends, cooldown) prevents duplicate invitations (accept_v14 WA4).
- Approved D58: closing an account with open financial obligations closes access only («التسوية المالية مستنية»); personal data is anonymized at final closure after settlement; closure is separate from suspension (accept_v14 DC1–DC4).
- Username patterns (tk + number, first name + number, member code, administrator-defined) with preview; duplicates refused in the batch and against every existing account (accept_v14 UN1–UN2).
