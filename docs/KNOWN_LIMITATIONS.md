# Known Limitations — TOKEN 0.12.0

The prototype is a design-first, single-file web app with fictional data. These limitations are deliberate or not yet addressed.

## By design (prototype phase)

- No backend, database, real authentication, real AI provider, WhatsApp API, push notifications, maps provider or Shorebird. All are simulated and labelled.
- State lives in the browser (`localStorage`); there is no real multi-device synchronization. TOKEN Live runs as a single-device simulation (split view).
- The "restart" after an update is simulated inside the same tab; drafts survive because nothing really restarts. The deferral logic is what is being demonstrated.
- Approvals recorded in the decision centre are demo responses, never the Product Owner's final sign-off.

## Requirements text

- The original text of §84–101 is not available. `docs/requirements/ADDENDUM_084_101.md` holds a consolidated restatement, labelled as not verbatim.
- Voice-note requirements exist only as a summary (`docs/requirements/VOICE_TRANSCRIPTS.md`); no transcript.

## Functional gaps

- Question text import creates single, multiple and true/false questions only. Ordering, matching, short answer, verse and audio questions are created in the editor.
- Complete-the-verse questions cannot be published until the church chooses an approved Bible text (U3).
- Audio questions use a simulated player; no audio upload.
- The permissions centre has presets, search, risk flags and impact previews, but no separate simple/advanced mode.
- A few minor entities still lack a full CRUD audit (`docs/CRUD_MATRIX.md`).
- The demo-mode button («وضع العرض») floats over content on small screens; content can be scrolled past it. It does not exist in production.

## Testing

- Mobile checks are automated in headless Chrome (widths 320–768, landscape, dark theme, 125 % zoom, keyboard simulation, touch-target hit areas, long text, 500-member list) with screenshots in `docs/ux/`. A review on real Android and iOS phones (real keyboard, notch, font scaling, screen readers) has **not** been done and is still required.
- Large text is approximated with page zoom, not the operating system's font scaling.
