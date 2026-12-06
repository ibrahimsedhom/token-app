# Competition Coverage Report — TOKEN 0.12.0 (§206–213)

Each area lists the executed tests that cover it **directly**. Nothing is reported through an unrelated test.

## Question types (§207–208)

| Type | Authoring + preview | Grading | Participant interface | Status | Tests |
|---|---|---|---|---|---|
| Single choice | yes | exact | options | Implemented | accept_comp K*, CP12 |
| Multiple choice | yes | set, no partial credit by default | options | Implemented | CP12 |
| True / false | yes | exact | two options | Implemented | accept_comp |
| Image question | yes | as single | image + options | Implemented | accept_comp |
| Ordering | yes (items, up/down) | exact sequence | up/down buttons | Implemented | QT1, QT3, QT9 |
| Matching | yes (pairs) | all pairs | select per item | Implemented | QT1, QT4, QT9 |
| Short answer | yes (accepted variants) | Arabic normalization (hamza, taa marbuta, diacritics) | text field | Implemented | QT1, QT5, QT9 |
| Poll | yes | **never scored or rewarded** | options | Implemented | QT9, QT10, AN1 |
| Complete the verse | yes (source, book, chapter, verse, prompt, human review) | normalized | text field | **Publication blocked** until an approved source is chosen (U3) | QT6, QT7, QT11 |
| Audio | yes (label, length) | as single | **simulated** play control | Simulation | QT8 |

Editing bumps the question version and keeps history (QT12); duplication from the bank (`duplicateQuestion`); every scored type needs a valid model answer before publishing (QT2). Text import creates single / multiple / true-false questions only — the other types are made in the editor (known limitation).

## Assistant and analytics (§209–210)

- Assistant review (duplicates, ambiguous options, answer variants, coverage gaps, 5-day schedule) is a deterministic, labelled simulation. It never publishes, never writes scripture, never judges faith (AN2–AN4, CP14, CP15).
- Learning analytics: hardest questions, unanswered, topics, participation trend — aggregate only, no names (AN1, AN2). Members see only their own progress, labelled "not a spiritual score" (AN5). No permanent ranking exists (RP6, accept A28).

## TOKEN Live (§211)

20-second default, accuracy-first ranking with an accuracy-only option, shared ties, zero never wins, scoring mode and eligible questions frozen at start, simulated participants separate (accept_live L1–L46, CP1–CP3, CP19).

## TOKEN Teams (§212)

Automatic balanced split + manual editor (names, colours, member moves, size preview), unassigned/duplicate validation, freeze at start, normalized team score, 5 tokens per member of the winning team through the rule engine, absent members excluded by default, practice gives nothing, no duplicate rewards (TM1–TM5, CP9–CP11).

## Result privacy (§213)

Separate permissions: own result, named results in scope, aggregate results, publish results, publish winners, regrade, rewards, export (RP1, RP2, CP4, CP5, CP20). Before announcement a member sees only their own result (RP3); the announcement shows only consenting winners (RP4); aggregate-only staff see no names (RP5).
