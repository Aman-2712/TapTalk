# TapTalk

> **Affordable, offline-first assistive communication (AAC) SaaS platform for people with speech and communication disabilities.**

Built for **PS-HEALTH-04 (Advanced)** — *Affordable Assistive Communication Tool for Speech Disabilities*, aligned with the [WHO Assistive Technology Assessment (ATA) Toolkit](https://www.who.int/tools/ata-toolkit).

---

## Why TapTalk?

Existing AAC apps cost **\$250–\$300+ upfront**, are locked to expensive tablets, and are predominantly English-first. **TapTalk** makes everyday communication accessible on any affordable phone, tablet, or browser — **even with limited or zero internet connectivity**.

- **Cross-Platform & Offline-First (PWA):** Runs in any modern browser and works offline via IndexedDB + Service Workers.
- **Built for Independence:** Symbol grid, sentence builder, type-to-speak, and always-accessible emergency quick-needs bar.
- **Personalized by Caregivers:** PIN-protected Caregiver Studio to add custom phrases, photos, categories, and recorded voice clips.
- **Adaptive Accessibility:** Configurable grid sizes (2×2 to 6×6), high-contrast themes, dwell-time selection, and single-switch auto-scanning.
- **Clear, User-Controlled Speech:** Adjustable speech rate, pitch, volume, and word pacing with active word highlighting and multilingual output.
- **Ready for Clinics & Schools (SaaS):** Multi-profile management, remote vocabulary sharing, and usage/evaluation metrics (*taps-to-message*, response time, top needs).

---

## Product Architecture

1. **Communicator App (Offline-First PWA)** — Symbol grid, sentence strip, type-to-speak, emergency quick bar, live speech controls, and adaptive interaction modes.
2. **Caregiver Studio (PIN-Locked)** — Custom card/category builder, photo & audio support, accessibility profile tuning, and JSON/QR board export & import.
3. **Clinic / Therapist Console (SaaS Layer)** — Multi-user profiles, remote board syncing, communication analytics, and WHO ATA-aligned evaluation reports.

---

## Proposed Tech Stack

- **Frontend / PWA:** Next.js (React + TypeScript) + Tailwind CSS
- **State & Offline Storage:** Zustand + Dexie.js (IndexedDB) + Service Worker
- **Speech Engine:** Web Speech API (offline device voices) + custom recorded audio clips
- **Icons / Symbols:** Lucide Icons + Open-source AAC symbol packs / custom uploads
- **Backend / SaaS Layer (Phase 2):** Supabase (Auth, Postgres, Storage, RLS)

---

## SaaS Business Model

| Tier | Target | Highlights |
| :--- | :--- | :--- |
| **Free** | Individuals & families | Core offline AAC board, default vocabulary, local TTS, PIN lock |
| **Family Pro** | Households | Cloud sync, unlimited custom photo/voice cards, multilingual packs, QR backup |
| **Clinic / School** | SLPs, special-ed schools, hospitals | Multi-patient dashboard, remote board pushes, analytics & evaluation reports |

---

## Team & Collaboration (4 Members)

We are a **4-person team** building TapTalk together. Suggested ownership split (adjust as needed):

| Member | Suggested Role | Focus Area |
| :--- | :--- | :--- |
| **Lead (Aman)** | Architecture, Core AAC & Integration | Repo setup, state/offline layer (IndexedDB/PWA), sentence builder, merging PRs |
| **Member 2** | Accessibility & Speech Engine | Speech output & pacing controls, auto-scanning, dwell-time, high-contrast & grid scaling |
| **Member 3** | Caregiver Studio & Multilingual | PIN-locked editor, custom cards/photos/voice clips, QR/JSON export-import, language packs |
| **Member 4** | SaaS Console, Analytics & Pitch | Usage/evaluation dashboard, WHO ATA checklist, pricing/landing page, demo & deck |

### Git Workflow

- **`main`** is the protected integration branch — always keep it runnable.
- Create feature branches from `main` using the format:
  - `feat/<short-name>` — new features (e.g., `feat/speech-engine`)
  - `fix/<short-name>` — bug fixes
  - `docs/<short-name>` — documentation updates
- Pull latest `main` before starting new work:
  ```bash
  git checkout main
  git pull origin main
  git checkout -b feat/your-feature
  ```
- Open a Pull Request into `main` once your feature works locally. At least one teammate reviews before merging.

---

## Local Setup

> Project scaffolding is next! Once initialized, run:

```bash
git clone https://github.com/Aman-2712/TapTalk.git
cd TapTalk
npm install
npm run dev
```

---

## Roadmap

- [x] Select PS-HEALTH-04 & initialize TapTalk repository
- [ ] Scaffold Next.js + TypeScript + Tailwind + PWA offline shell
- [ ] Build Core AAC Grid, Sentence Strip & Emergency Quick Bar
- [ ] Implement Speech Output Engine with user-controlled pacing
- [ ] Add Adaptive Accessibility Modes (grid size, high contrast, auto-scan, dwell)
- [ ] Build PIN-locked Caregiver Studio (CRUD + photo/audio + JSON/QR share)
- [ ] Add Multilingual Support (English + regional languages)
- [ ] Build Evaluation & Analytics Dashboard (taps-to-message, top needs, offline badge)
- [ ] Wire SaaS Auth, Cloud Sync & Pricing Tiers (Supabase)

---

## Reference

- Problem Statement: **PS-HEALTH-04** — *Affordable Assistive Communication Tool for Speech Disabilities*
- Framework: [WHO Assistive Technology Assessment (ATA) Toolkit](https://www.who.int/tools/ata-toolkit)
