# Known Limitations — TOKEN 0.16.1

The prototype is a design-first, single-file web app with fictional data. These limitations are deliberate or not yet addressed.

## By design (prototype phase)

- 0.16.1 Offline-First is **simulated**: «الجهاز» and «السيرفر» share one browser's Local Storage; «جهاز 1 / جهاز 2» and «محاكاة انقطاع النت» are review-mode switches. No encryption, device binding, background sync or real server checks exist in the prototype — see `docs/OFFLINE_FIRST_ARCHITECTURE.md` §7. Follow-ups, assessments and edits offline are designed, not simulated.
- 0.16.1 WebKit checks run on GitHub Actions (Linux WebKit), not on an iPhone.

- 0.16.0: TOKEN Live rooms (code, QR, join link, waiting rooms, projector) run on one device; another «device» is another tab or account in the same browser. Scanning a room QR is simulated (the camera is not opened for room QR). Covers are chosen from built-in art (no upload). The mobile review used browser emulation of the iPhone status bar and home indicator — no physical device was used. The production design is in `docs/REALTIME_ARCHITECTURE.md`.

- 0.14.0 additions are simulations where the original says so: the map (fictional coordinates in a small demo area, no map service), place search and reverse geocoding (fictional places), WhatsApp sending (queue and progress only; «delivered» and «read» exist only with the WhatsApp Business API), camera and gallery permission prompts (simulated device dialogs), pull-to-refresh (re-reads local state; no server).

- No backend, database, real authentication, real AI provider, WhatsApp API, push notifications, maps provider or Shorebird. All are simulated and labelled.
- State lives in the browser (`localStorage`); there is no real multi-device synchronization. TOKEN Live runs as a single-device simulation (split view).
- The "restart" after an update is simulated inside the same tab; drafts survive because nothing really restarts. The deferral logic is what is being demonstrated.
- Approvals recorded in the decision centre are demo responses, never the Product Owner's final sign-off.

## Requirements text

- The original §84–101, the four voice transcriptions (copied as supplied, not verified against the audio) and the §251–263 specification are archived verbatim in `docs/requirements/`.
- §259 refers to a consolidated approval «extended to §250 with the original appendices». §245–250 were never supplied to this project; they could not be reconciled and nothing was reconstructed (R095).

## Functional gaps

- Complete-the-verse questions are drafts until a person reviews them and the church approves a Bible source (approved D62); Van Dyke is only suggested (D56). No Bible text is stored.
- Audio questions use a simulated player and images are described by label; there is no file upload or storage.
- There is no generated PDF file: the printable view uses the browser's «Save as PDF». CSV, genuine XLSX and technical JSON are real files.
- The permissions centre opens in «بسيط» for family admins and «متقدم» for the General Admin, remembered per user (approved D60).
- WhatsApp consent (D64, 0.14.1): recorded opt-in is mandatory and enforced on every path in the prototype. Guardian opt-in after a recorded guardian refusal needs a production guardian-facing flow (the guardian has no account in the prototype).
- Operations that are intentionally unavailable (hard deletes of history, late reopening) are listed in `CRUD_MATRIX.md`.
- The demo-mode button («وضع العرض») floats over content on small screens; content can be scrolled past it. It does not exist in production.

## Testing

- Mobile checks are automated in headless Chrome (0.13 adds MX1–MX2; 0.14 adds UX1–UX4: pull-to-refresh, tablet width, camera permission, overflow on the new screens) (widths 320–768, landscape, dark theme, 125 % zoom, keyboard simulation, touch-target hit areas, long text, 500-member list) with screenshots in `docs/ux/`. A review on real Android and iOS phones (real keyboard, notch, font scaling, screen readers) has **not** been done and is still required.
- Large text is approximated with page zoom, not the operating system's font scaling.
