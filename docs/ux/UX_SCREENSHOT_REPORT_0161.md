# Before / After — TOKEN 0.16.1 (four iPhone screenshots)

**Original** = the Product Owner's real iPhone screenshot (it shows the **0.15.0** interface — see `docs/MOBILE_UX_REVIEW_0161.md` §0). **Before** = 0.16.0 build, **After** = 0.16.1 build; both rendered in Chromium at 430×932 (iPhone Pro Max size), dark mode, with an emulated status bar (47 px) and home indicator (34 px), same role and screen as the original where one exists. Transient messages hidden. **This is not a reproduction of the original device environment and no screenshot was taken on a real device.**

| Screen | Original (iPhone) | Before (0.16.0) | After (0.16.1) | Note |
|---|---|---|---|---|
| Attendance Code Input (issue 1) | ![](0161/original_1_attendance.jpg) | ![](0161/before_attendance_code.jpg) | ![](0161/after_attendance_code.jpg) | InputActionGroup; the 10 px drop came from the shared «sec» class (root cause removed) |
| Manual Attendance (issue 1) | ![](0161/original_1_attendance.jpg) | ![](0161/before_manual_attendance.jpg) | ![](0161/after_manual_attendance.jpg) | SmartSelect field (arrow inside), reasons wrap onto rows, sticky button |
| Searchable Youth Selection | — | — | ![](0161/after_youth_select_open.jpg) | New searchable bottom sheet (Before: native picker) |
| Searchable Youth Selection — search | — | — | ![](0161/after_youth_select_search.jpg) | Search «مَار» with a diacritic still finds مارينا / ماريا |
| Wallet Buttons (issue 2) | ![](0161/original_2_wallet.jpg) | ![](0161/before_wallet.jpg) | ![](0161/after_wallet.jpg) | Equal width/height/top; same root cause as issue 1 |
| Live Waiting Room — participant (issue 3) | ![](0161/original_3_waiting_room.jpg) | ![](0161/before_live_waiting_room.jpg) | ![](0161/after_live_waiting_room.jpg) | Premium participant room |
| Live Waiting Room — participant, lower part | — | ![](0161/before_live_waiting_room_lower.jpg) | ![](0161/after_live_waiting_room_lower.jpg) | Cards, «تجريبي» labels, ready/leave |
| Host Waiting Room | — | ![](0161/before_host_waiting_room.jpg) | ![](0161/after_host_waiting_room.jpg) |  |
| Projector Waiting Room (1280×720) | — | ![](0161/before_projector_waiting_room.jpg) | ![](0161/after_projector_waiting_room.jpg) | Counts and simulated labels |
| Service Header «أسرة خريجين» (issue 4) | ![](0161/original_4_service_header.jpg) | ![](0161/before_service_header.jpg) | ![](0161/after_service_header.jpg) | GlobalAppHeader: no blur, aligned actions, subtitle not overlapped |
| Bottom Navigation | — | ![](0161/before_bottom_navigation.jpg) | ![](0161/after_bottom_navigation.jpg) | «وضع العرض» circle above the bar, last item clear |
| Sync Center (offline) | — | — | ![](0161/after_sync_center_offline.jpg) | New in 0.16.1 |
