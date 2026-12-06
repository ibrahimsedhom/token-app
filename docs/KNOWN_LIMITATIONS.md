# Known Limitations — TOKEN 0.13.0

The prototype is a design-first, single-file web app with fictional data. These limitations are deliberate or not yet addressed.

## By design (prototype phase)

- No backend, database, real authentication, real AI provider, WhatsApp API, push notifications, maps provider or Shorebird. All are simulated and labelled.
- State lives in the browser (`localStorage`); there is no real multi-device synchronization. TOKEN Live runs as a single-device simulation (split view).
- The "restart" after an update is simulated inside the same tab; drafts survive because nothing really restarts. The deferral logic is what is being demonstrated.
- Approvals recorded in the decision centre are demo responses, never the Product Owner's final sign-off.

## Requirements text

- The original text of §84–101 is still not available in this project (§240 says it exists in an earlier discussion). `docs/requirements/ADDENDUM_084_101.md` holds a consolidated restatement, labelled as not verbatim.
- Voice-note requirements exist only as a summary plus the PO's description in §240 (`docs/requirements/VOICE_TRANSCRIPTS.md`); no transcript wording.

## Functional gaps

- Complete-the-verse questions cannot be published until the church approves a Bible text; Van Dyke is only suggested (D56). No Bible text is stored.
- Audio questions use a simulated player and images are described by label; there is no file upload or storage.
- There is no generated PDF file: the printable view uses the browser's «Save as PDF». CSV, genuine XLSX and technical JSON are real files.
- The permissions centre opens in advanced mode by default (D60).
- Operations that are intentionally unavailable (hard deletes of history, late reopening) are listed in `CRUD_MATRIX.md`.
- The demo-mode button («وضع العرض») floats over content on small screens; content can be scrolled past it. It does not exist in production.

## Testing

- Mobile checks are automated in headless Chrome (0.13 adds MX1–MX2 for the new screens) (widths 320–768, landscape, dark theme, 125 % zoom, keyboard simulation, touch-target hit areas, long text, 500-member list) with screenshots in `docs/ux/`. A review on real Android and iOS phones (real keyboard, notch, font scaling, screen readers) has **not** been done and is still required.
- Large text is approximated with page zoom, not the operating system's font scaling.
