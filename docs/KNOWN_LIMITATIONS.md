# Known Limitations — TOKEN 0.14.0

The prototype is a design-first, single-file web app with fictional data. These limitations are deliberate or not yet addressed.

## By design (prototype phase)

- 0.14.0 additions are simulations where the original says so: the map (fictional coordinates in a small demo area, no map service), place search and reverse geocoding (fictional places), WhatsApp sending (queue and progress only; «delivered» and «read» exist only with the WhatsApp Business API), camera and gallery permission prompts (simulated device dialogs), pull-to-refresh (re-reads local state; no server).

- No backend, database, real authentication, real AI provider, WhatsApp API, push notifications, maps provider or Shorebird. All are simulated and labelled.
- State lives in the browser (`localStorage`); there is no real multi-device synchronization. TOKEN Live runs as a single-device simulation (split view).
- The "restart" after an update is simulated inside the same tab; drafts survive because nothing really restarts. The deferral logic is what is being demonstrated.
- Approvals recorded in the decision centre are demo responses, never the Product Owner's final sign-off.

## Requirements text

- 0.14.0: the original text of §84–101 and the available voice-note transcriptions were supplied and are archived verbatim (`docs/requirements/ADDENDUM_084_101_ORIGINAL.md`, `VOICE_TRANSCRIPTS_ORIGINAL.md`). The transcriptions were copied as supplied; they were not re-transcribed or verified against the audio.
- The TOKEN 0.14.0 «Final Design Closure specification, sections 251–263» named in the 0.14.0 request was **not attached** and is not in this project. It could not be executed verbatim; 0.14.0 instead closes every gap found against the original §84–101, the voice notes and the approved decisions D58/D60/D61/D62/D63.

## Functional gaps

- Complete-the-verse questions are drafts until a person reviews them and the church approves a Bible source (approved D62); Van Dyke is only suggested (D56). No Bible text is stored.
- Audio questions use a simulated player and images are described by label; there is no file upload or storage.
- There is no generated PDF file: the printable view uses the browser's «Save as PDF». CSV, genuine XLSX and technical JSON are real files.
- The permissions centre opens in «بسيط» for family admins and «متقدم» for the General Admin, remembered per user (approved D60).
- WhatsApp consent enforcement for unrecorded consent is a setting that is off in the prototype (D64); a recorded refusal always blocks. Production must enable it.
- Operations that are intentionally unavailable (hard deletes of history, late reopening) are listed in `CRUD_MATRIX.md`.
- The demo-mode button («وضع العرض») floats over content on small screens; content can be scrolled past it. It does not exist in production.

## Testing

- Mobile checks are automated in headless Chrome (0.13 adds MX1–MX2; 0.14 adds UX1–UX4: pull-to-refresh, tablet width, camera permission, overflow on the new screens) (widths 320–768, landscape, dark theme, 125 % zoom, keyboard simulation, touch-target hit areas, long text, 500-member list) with screenshots in `docs/ux/`. A review on real Android and iOS phones (real keyboard, notch, font scaling, screen readers) has **not** been done and is still required.
- Large text is approximated with page zoom, not the operating system's font scaling.
