# Eye Tracking and Assistive Communication Architecture

## Frontend modules

- `src/lib/eye-tracking.ts`: MediaPipe Face Landmarker initialization, face/iris tracking and head-pose estimation.
- `src/lib/dwell-selection.ts`: independent stable-target dwell timer, cancellation and cooldown.
- `src/lib/visual-interaction-expert.ts`: deterministic confidence and selection-state evaluation.
- `src/lib/communication-expert.ts`: local vocabulary and rule-based sentence construction.
- `src/lib/dwell-selection.ts`: accidental-selection cooldown and gaze-loss cancellation.
- `src/app/calibration`: guided camera, eye, movement, calibration and grid-test flow.
- `src/app/dashboard`: communication dashboard with optional eye-controlled AAC grid.

Raw webcam frames are processed locally in the browser and are not uploaded by the eye-tracking engine.

## Backend resources

- `GET/PUT /api/v1/eye/calibration`
- `GET/PUT /api/v1/eye/settings`
- `GET /api/v1/communication/vocabulary`
- `POST /api/v1/communication/construct`
- `POST /api/v1/communication/phrases`

Migration `0003_eye_tracking_resources.py` persists calibration measurements, gaze settings,
communication vocabulary and saved phrases.

## Offline behavior

Calibration and communication vocabulary remain available in Dexie IndexedDB.
Core AAC construction and text-to-speech do not require cloud AI. Backend writes
are attempted when available and can fall back to local persistence.
