# Thread: Eye-Gaze & Full-Viewport Particle Sphere Architecture

- **Status:** Implemented & verified (`npm run build` exit 0, 8/8 static routes)
- **Date:** 2026-12-22

## Architectural Pivot Locked In
1. **Color Palette:** Pure `#061814` Deep Pine + **Smoke White** (`#ECEFED` / `#F2F4F3` / `#CFD8D5`) + Fresh Mint (`#34D399`).
2. **Hero & Navbar:**
   - Top navbar (`Navbar.tsx`) overlays `/` with a smooth dark `#061814` fade gradient (`bg-gradient-to-b from-[#061814] via-[#061814]/85 to-transparent`).
   - Full-viewport hero (`min-h-screen`) with scrolling marquee ticker removed.
   - Right hero canvas (`HeroPlayground.tsx`) renders a live 60fps 3D Fibonacci particle sphere (gold-amber upper hemisphere, silver-white lower hemisphere, pointer parallax, click-to-pulse + `speakText`).
3. **Eye-Gaze & Blink Communication Channel (`EyeGazeChannel.tsx`):**
   - Left: watermark-free crosshair (`+`) 3×3 AAC grid (`Food`, `Water`, `Pain`, `Hunger`, `Thirst`, `Help`, `Restroom`, `Medicine`, `Sleep`).
   - Center: optical camera tracking module with live `LOCK:` readout & scan beam.
   - Right: dot-matrix halftone eye (`<canvas>`) with pupil tracking + animated blink confirmation (`B` key / Blink button / click tile → mint flash + Web Speech output).
4. **Phrasal & Verbal Bridge (`HandshakeBridge.tsx`):**
   - Cleaned `public/handshake-bridge.png` (`mix-blend-screen` on `#061814`) illustrating the 3-stage bridge: `01 Gaze & Tap Input` → `02 Phrasal Composition` → `03 Verbal Voice Output`.

## Next Suggested Step
- Wire real webcam-based eye-gaze / blink detection (e.g., MediaPipe Face Landmarker) into `/board` as an optional hands-free input mode alongside Direct Tap, Dwell, and Auto-Scan.
