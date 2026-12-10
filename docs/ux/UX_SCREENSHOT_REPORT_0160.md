# Before / After screenshot report — TOKEN 0.16.0

**Before** = 0.15.0 build, **After** = 0.16.0 build, both in Chromium with an emulated iPhone status bar (47 px) and home indicator (34 px), installed-PWA mode, 390×844 unless stated. Transient messages were hidden in the TOKEN Live captures only. **Real device verification: not done for any screen.** The three iPhone screenshots mentioned in the request were not attached, so there is no "original" image to compare against.

Root causes, fixes, files and tests per issue: `docs/MOBILE_UX_REVIEW_0160.md`.

| Screen | Before (0.15.0) | After (0.16.0) | Note |
|---|---|---|---|
| Login | ![](0160/before_login_390x844.jpg) | ![](0160/after_login_390x844.jpg) | Sign-in screen; unchanged layout, button sizes normalised |
| Dashboard (member) | ![](0160/before_marina_m-home_390x844.jpg) | ![](0160/after_marina_m-home_390x844.jpg) | Welcome message no longer covers the header; review button compact |
| Wallet 360 px (reported issue 1) | ![](0160/before_marina_m-wallet_360x640.jpg) | ![](0160/after_marina_m-wallet_360x640.jpg) | Buttons equal height and aligned (ButtonGroup) |
| Wallet 390 px | ![](0160/before_marina_m-wallet_390x844.jpg) | ![](0160/after_marina_m-wallet_390x844.jpg) |  |
| Family dashboard «أسرة خريجين» (reported issue 2) | ![](0160/before_grads_a-home_390x844.jpg) | ![](0160/after_grads_a-home_390x844.jpg) | Header not covered; banner art moved away from the title |
| Family dashboard 320 px | ![](0160/before_grads_a-home_320x568.jpg) | ![](0160/after_grads_a-home_320x568.jpg) | Title one line; art reduced |
| Service management | ![](0160/before_grads_a-service_390x844.jpg) | ![](0160/after_grads_a-service_390x844.jpg) | Header actions as icon buttons; title readable |
| Super Admin dashboard | ![](0160/before_superadmin_z-home_390x844.jpg) | ![](0160/after_superadmin_z-home_390x844.jpg) |  |
| Super Admin structure | ![](0160/before_superadmin_z-org_390x844.jpg) | ![](0160/after_superadmin_z-org_390x844.jpg) |  |
| Attendance (servant) | ![](0160/before_mariam_s-attend_390x844.jpg) | ![](0160/after_mariam_s-attend_390x844.jpg) |  |
| Attendance QR (member) | ![](0160/before_marina_m-qr_390x844.jpg) | ![](0160/after_marina_m-qr_390x844.jpg) |  |
| Daily competition | ![](0160/before_marina_m-comp_390x844.jpg) | ![](0160/after_marina_m-comp_390x844.jpg) |  |
| Settings | ![](0160/before_general_k-settings_390x844.jpg) | ![](0160/after_general_k-settings_390x844.jpg) |  |
| Sounds settings | ![](0160/before_marina_x-sound_390x844.jpg) | ![](0160/after_marina_x-sound_390x844.jpg) | New «أصوات المسابقة المباشرة» switch and volume |
| Notifications | ![](0160/before_marina_x-notices_390x844.jpg) | ![](0160/after_marina_x-notices_390x844.jpg) |  |
| TOKEN Live — host waiting room | ![](0160/before_host_lobby.jpg) | ![](0160/after_host_lobby.jpg) | Code, QR, link, projector, room settings, participants |
| TOKEN Live — participant waiting room (reported issue 3) | ![](0160/before_participant_lobby.jpg) | ![](0160/after_participant_lobby.jpg) | Host, status, ready, leave, privacy |
| TOKEN Live — join by code | ![](0160/before_join_by_code.jpg) | ![](0160/after_join_by_code.jpg) | 0.15 had no join-by-code screen (Before shows the screen that route opened) |
| Host control center | ![](0160/before_host_control.jpg) | ![](0160/after_host_control.jpg) | Progress, time, answered, pause/skip/end |
| Live question | ![](0160/before_live_question.jpg) | ![](0160/after_live_question.jpg) | Timer ring, shapes and colours |
| Answered | ![](0160/before_answered.jpg) | ![](0160/after_answered.jpg) |  |
| Answer reveal | ![](0160/before_answer_reveal.jpg) | ![](0160/after_answer_reveal.jpg) | Correct marked, «إجابتك» tag |
| Host after close | ![](0160/before_host_reveal.jpg) | ![](0160/after_host_reveal.jpg) | Distribution only after close |
| Results (host) incl. TOKEN Teams | ![](0160/before_results_host.jpg) | ![](0160/after_results_host.jpg) |  |
| Results (participant) | ![](0160/before_results_participant.jpg) | ![](0160/after_results_participant.jpg) |  |
| Projector — countdown (1280×720) | ![](0160/before_projector_countdown.jpg) | ![](0160/after_projector_countdown.jpg) | New in 0.16 (Before: route did not exist → access message) |
| Projector — question | ![](0160/before_projector_question.jpg) | ![](0160/after_projector_question.jpg) |  |
| Projector — reveal | ![](0160/before_projector_reveal.jpg) | ![](0160/after_projector_reveal.jpg) |  |
