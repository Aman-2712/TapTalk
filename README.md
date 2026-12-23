# TapTalk — Powered By Blink

> **Adaptive, offline-first eye-gaze, blink-to-speak, and multilingual assistive communication (AAC) SaaS platform for people with speech, motor, squint, and visual disabilities.**

**Live Production Deployment:** [tap-talk-jet.vercel.app](https://tap-talk-jet.vercel.app/)  
**Repository:** [Aman-2712/TapTalk](https://github.com/Aman-2712/TapTalk)  
Built for **PS-HEALTH-04 (Advanced)** — *Affordable Assistive Communication Tool for Speech Disabilities*, aligned with the [WHO Assistive Technology Assessment (ATA) Toolkit](https://www.who.int/tools/ata-toolkit).

---

## Why TapTalk — Powered By Blink?

Traditional AAC hardware costs **\$250–\$3,000+**, locks users into proprietary tablets, and breaks for users with **strabismus (single/dual squint)**, **severe paralysis**, or **blindness + non-verbal needs**. **TapTalk** turns any standard laptop or phone camera into an adaptive, offline-capable assistive voice and emergency alert studio.

- **BLINK Adaptive Vision Engine:** Runs MediaPipe FaceLandmarker + 9-point Ridge polynomial calibration + head-translation compensation + constant-velocity (`240 px/s`) gaze pointer with sustained intentional blink gating (`220ms–1600ms`) so natural micro-blinks never false-trigger.
- **Auto-Adapts to User Condition:**
  1. **Binocular Non-Verbal:** Dual-eye gaze + intentional blink-to-speak across core & custom needs tiles.
  2. **Single-Eye Squint:** Compares left/right eyelid openness and locks onto the clearer dominant eye.
  3. **Dual-Eye Squint / Paralysis:** Falls back to nose-tip yaw/pitch head-pose steering.
  4. **Blind + Non-Verbal (`Time-to-Speech` + `Speech-to-Speech`):** Speaks options aloud on a `4s` audio countdown (auto-advances on timeout; confirms on tap, blink, or `Space`) and speaks caregiver replies back to the user.
  5. **Bedridden Night-Care Distress:** Repeats unmistakable TapTalk Web Audio chimes every `5s` or `10s` until silenced via **Shake-to-Stop** (`DeviceMotion`) or `Space`.
- **Multilingual Voice Output (`EN · TE · HI · TA · ES`):** Instant switching and localized Web Speech API synthesis across **English (`en-IN`)**, **Telugu (`te-IN`)**, **Hindi (`hi-IN`)**, **Tamil (`ta-IN`)**, and **Spanish (`es-ES`)**.
- **Real-Time Caregiver Alerts:** Dispatches instant alerts across up to **6 emergency contacts** (SMS via Twilio, Email via Resend / Gmail SMTP, browser notifications, and repeating siren chimes).
- **Offline-First PWA:** IndexedDB (`Dexie.js`), Zustand state persistence, and Service Worker (`taptalk-shell-v43`) keep the board, speech, and chimes working even with zero internet.

---

## Key Application Routes

| Route | Purpose |
| :--- | :--- |
| `/` | Product overview, BLINK Engine architecture, and SaaS pricing |
| `/dashboard` | Authenticated workspace hub & quick launcher |
| `/eye-gaze/calibrate` | 9-point eye, squint & head-pose calibration + verification |
| `/eye-gaze/live` | Live camera-driven communication grid, custom sub-grid & emergency alerts |
| `/simulations` | Interactive **Assistive Simulations Hub** for all 5 disability modes + multilingual switcher |
| `/board` | Touch / dwell / auto-scan AAC communication board & sentence builder |
| `/alerts` | Emergency contacts manager (SMS/Email) & repeat-siren configuration |
| `/analytics` | Communication telemetry (*taps-to-message*, top needs, offline/online logs) |
| `/studio` | PIN-locked Caregiver Studio for custom needs, phrases & board management |

---

## Tech Stack

- **Frontend / PWA:** Next.js 16 (App Router, React, TypeScript), Tailwind CSS, Lucide Icons
- **Vision & Gaze:** `@mediapipe/tasks-vision` (FaceLandmarker), 6-term Ridge polynomial calibration, constant-velocity pointer, sustained EAR + blendshape blink gating
- **Speech & Audio:** Web Speech API (`en-IN`, `te-IN`, `hi-IN`, `ta-IN`, `es-ES`) + Web Audio API TapTalk chimes + `DeviceMotion` Shake-to-Stop
- **Offline Storage:** Zustand + Dexie.js (IndexedDB) + Service Worker
- **Backend / Alerts (FastAPI):** Python FastAPI (`backend/app/main.py`) with Twilio SMS, Resend + Gmail SMTP email alerts, WebSocket recognition stream, and AI expert systems

---

## Local Setup

### 1. Frontend (Next.js)

```bash
git clone https://github.com/Aman-2712/TapTalk.git
cd TapTalk
npm install
npm run dev
```

Or build and run in production mode:

```bash
npm run build
npx next start -p 3000
```

### 2. Backend (FastAPI — Optional for SMS/Email Alerts & AI Endpoints)

```bash
cd backend
pip install -r requirements.txt
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000
```

Set `NEXT_PUBLIC_API_URL` in Vercel Project Settings to your hosted FastAPI URL to enable live SMS/Email dispatch from `https://tap-talk-jet.vercel.app/`.

---

## Roadmap

- [x] Select PS-HEALTH-04 & initialize TapTalk repository
- [x] Build Next.js + TypeScript + Tailwind + Offline-First PWA shell
- [x] Implement Core AAC Grid, Custom Needs Sub-Grid & Sentence Strip
- [x] Build BLINK Engine (9-point calibration, single/dual squint, head-pose fallback, constant-velocity pointer, intentional blink gating)
- [x] Build Interactive **Simulations Hub** (`/simulations`) for all 5 disability workflows including Blind `4s` Time-to-Speech & Speech-to-Speech
- [x] Add Multilingual Support (`EN`, `TE`, `HI`, `TA`, `ES`) with localized speech synthesis
- [x] Integrate Caregiver Emergency Alerts (Twilio SMS, Resend/SMTP Email, `5s/10s` Siren + Shake-to-Stop)
- [x] Deploy live frontend to Vercel ([tap-talk-jet.vercel.app](https://tap-talk-jet.vercel.app/))

---

## Reference

- Problem Statement: **PS-HEALTH-04** — *Affordable Assistive Communication Tool for Speech Disabilities*
- Framework: [WHO Assistive Technology Assessment (ATA) Toolkit](https://www.who.int/tools/ata-toolkit)
