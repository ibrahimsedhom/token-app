# Stakeholder voice messages

> **Status (0.14.0): the available transcription files have been supplied and are archived verbatim in
> [`VOICE_TRANSCRIPTS_ORIGINAL.md`](VOICE_TRANSCRIPTS_ORIGINAL.md)** (token01, token02, token04-skip, token05-skip;
> copied with timestamps and transcription imperfections, not re-transcribed or verified against the audio).
> Comparison with the prototype: [`COMPLIANCE_084_101.md`](COMPLIANCE_084_101.md#voice-note-transcripts).
> The audio files themselves are still not published (they contain a real person's voice).

History (earlier status, kept for traceability):

| File (as uploaded) | Received | Format |
|---|---|---|
| token01.ogg / token01.mp3 | 3 December 2026 | voice message (Arabic) |
| token02.ogg / token02.mp3 | 3 December 2026 | voice message (Arabic) |

The audio files are not published in the repository (they contain a real person's voice). No speech-to-text tool is available in this working session, so a verbatim transcript could not be produced here, and none is fabricated.

Requirements that the specifications themselves attribute to the voice messages (quoted from the written addenda, not from the audio):
- Member-level exception for a member serving in another church meeting at the same time: exempt from attendance eligibility and from the minimum token contribution; may book with zero tokens and pay fully in cash (`ADDENDUM_102_115.md`, `AUDIT_161_195.md` §181).
- TOKEN Live: everyone opens TOKEN at a scheduled time with their existing account; no QR, no game PIN, no external application, no projector; the whole question and choices appear on each phone (`ADDENDUM_136_160.md`, `AUDIT_161_195.md` §185).
- Existing children's data should be imported from the existing database, not re-entered or operated through Excel (`AUDIT_161_195.md` §176).

## Action requested from the Product Owner
If a written transcript exists, please send it so it can be stored here verbatim.


---

## Source-derived summary supplied by the Product Owner (§199, 0.12.0)

> Copied verbatim from §199 of `EXTENSION_196_220.md`. The Product Owner states it is "a faithful requirement summary,
> not a claimed verbatim audio transcript". The audio transcripts themselves are still not stored.

## 199. Recover Both Original Audio Requirements

Archive the following source-derived requirement summary.

Audio requirement 1:

The exception switch must exist inside the member's own profile, not only inside each trip configuration.

Audio requirement 2:

Some members serve in another church meeting at the same time as their regular meeting. They cannot attend and earn sufficient attendance tokens.

These members must not be excluded from trips merely because the trip requires a 25% token contribution or attendance eligibility.

The approved member exception allows them to book with zero mandatory tokens and pay the entire event price in cash.

Required behavior:

- Profile-level exception.
- Automatic application to eligible bookings.
- Zero mandatory token contribution.
- Full cash payment.
- Normal payment approval.
- No fabricated attendance.
- No fabricated rewards.
- No automatic wallet deduction.
- Historical booking protection.
- Other booking restrictions remain active.

Keep voluntary token contribution configurable and off by default unless approved.

The above is a faithful requirement summary, not a claimed verbatim audio transcript.


## Product Owner description in §240 (0.13.0) — a description, not transcript wording

The two audio requirements specify:

- A member-profile exception switch.
- Attendance and minimum-token exemptions.
- Full cash booking for members who serve elsewhere during the same meeting time.

Where this lives in the prototype: the exception switch in the member profile («الاستثناءات») — `ExceptionPanel`; exempt members bypass the attendance condition, pay zero mandatory tokens and book in full cash; voluntary tokens are off by default (accept_exc X1–X30, §229). The recordings and their transcripts are still not available; no wording has been invented.
