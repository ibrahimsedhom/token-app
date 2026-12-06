# Competition Coverage Report — TOKEN 0.14.0 (§206–213, §230–237)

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

Every scored type needs a valid model answer before publishing (QT2). Duplication from the bank (`duplicateQuestion`).

### Structured import / export (§235)

Schema `token-questions/1` as JSON or CSV, for all ten types (image and audio as described metadata, labelled as simulations). Templates, type detection, Arabic header aliases and manual column mapping, model-answer validation, duplicate detection against the bank and inside the file, preview, row-level correction, safe retry, and export that imports back unchanged. Binary files (Word, PDF, Excel, images, audio) are refused with a message — never «parsed». Tests: QI1–QI12.

### Version history (§236)

Each edit keeps the full earlier question with author, date and change reason. The history sheet lists every version, compares any two side by side (text, options, model answer, accepted answers, difficulty, category, explanation, reference) and shows where the question was used and with which version. Restoring creates a new version; competitions keep their own snapshot. Tests: QT12, QH1–QH5.

## Assistant and analytics (§209–210)

- Assistant review (duplicates, ambiguous options, answer variants, coverage gaps, 5-day schedule) is a deterministic, labelled simulation. It never publishes, never writes scripture, never judges faith (AN2–AN4, CP14, CP15).
- Learning analytics: hardest questions, unanswered, topics, participation trend — aggregate only, no names (AN1, AN2). Members see only their own progress, labelled "not a spiritual score" (AN5). No permanent ranking exists (RP6, accept A28).

## TOKEN Live (§211)

20-second default, accuracy-first ranking with an accuracy-only option, shared ties, zero never wins, scoring mode and eligible questions frozen at start, simulated participants separate (accept_live L1–L46, CP1–CP3, CP19).

## TOKEN Teams (§212)

Automatic balanced split + manual editor (names, colours, member moves, size preview), unassigned/duplicate validation, freeze at start, normalized team score, 5 tokens per member of the winning team through the rule engine, absent members excluded by default, practice gives nothing, no duplicate rewards (TM1–TM5, CP9–CP11).

## Result privacy (§213)

Separate permissions: own result, named results in scope, aggregate results, publish results, publish winners, regrade, rewards, export (RP1, RP2, CP4, CP5, CP20). Before announcement a member sees only their own result (RP3); the announcement shows only consenting winners (RP4); aggregate-only staff see no names (RP5).

## Daily competition defaults (§230)

10:00–11:00 PM Africa/Cairo, configurable per family; score and model answers are shown after the competition closes (0.13 default); optional review gate; autosave and automatic submission at closing time (FD2, accept_comp).

## Smart Practice (§237)

Practice answers are kept privately per session; the member sees sessions, topics, questions to revise and a suggestion; staff see a summary without the questions; nothing is rewarded or ranked (PH1–PH4).

## 0.14.0 — approved D62

Unreviewed complete-the-verse questions (no human review, or a source the church has not approved) are saved as **drafts** («مسودة» with the reasons in the form and the bank). They fail competition validation and are never picked automatically until reviewed with an approved source. Tests: accept_v14 DC9–DC10. No Bible text is stored; the demo prompts are placeholders.
