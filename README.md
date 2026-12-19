# EatHealthy

Full-stack nutrition tracking, meal planning, hydration, and food-scanning web and Android application (formerly NutriVision AI).

## Overview

EatHealthy helps users log meals, track daily calories and macronutrients, monitor hydration, scan food images directly in the browser with TensorFlow.js, and persist user data across sessions. It pairs with the companion Express API in [Pratik4414/eathealthy-backend](https://github.com/Pratik4414/eathealthy-backend).

## Key Features

- **Authentication & User Profiles:** Email/password and Google OAuth via Firebase Authentication with user-scoped Firestore rules (`firestore.rules`).
- **Food Scanning (`src/pages/FoodScan.tsx`):** Client-side image classification using a Teachable Machine TensorFlow.js model (`public/model/`) supporting 10 food classes (`banana`, `chicken breast`, `dal`, `egg`, `paneer`, `raw oats`, `rice`, `roti`, `boiled soya chunks`, `sweet potato`).
- **Nutrition Lookup Integration:** Calls `eathealthy-backend` (`POST /get-nutrition`) with a timeout and gracefully falls back to a local macro map when offline or unavailable.
- **Meal Planning, Hydration & Analytics:** Dedicated views for Dashboard, Meals, Calories, Hydration, Stage Prep, AI Coach, and Settings with Recharts visualizations and Framer Motion transitions.
- **Optional Cloud Sync:** Supabase client integration for meal logging (`VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`).
- **Mobile Packaging:** Capacitor Android project under `android/`.

## Tech Stack

- **Frontend:** React 19, TypeScript 5.9, Vite 7, Tailwind CSS 3, React Router 7, Recharts, Framer Motion, Lucide React
- **ML (Client-side):** TensorFlow.js (`@tensorflow/tfjs`) + Teachable Machine image model
- **Auth & Data:** Firebase Authentication, Cloud Firestore, Supabase JS (optional)
- **Mobile:** Capacitor 8 (Android)
- **Companion Backend:** [eathealthy-backend](https://github.com/Pratik4414/eathealthy-backend) (Node.js + Express 5 + OpenFoodFacts API)

## Architecture

```text
React/Vite Frontend (+ Capacitor Android)
  ├── Firebase Auth / Firestore  (user accounts & profiles; protected by firestore.rules)
  ├── TensorFlow.js Model        (public/model/ — 224×224 food image classification)
  ├── Backend Nutrition API      (VITE_BACKEND_URL/get-nutrition → OpenFoodFacts / local JSON)
  └── Optional Supabase Sync     (meals table when VITE_SUPABASE_* env vars are set)
```

## Folder Structure

```text
Eathealthy/
├── android/               # Capacitor Android project
├── food dataset/          # Raw food image screenshots used during dataset preparation
├── public/model/          # Exported Teachable Machine TF.js model & metadata.json
├── scripts/gen-env.mjs    # Helper script to generate local .env
├── src/
│   ├── components/        # Shared UI components (AppShell, Sidebar, TopBar, etc.)
│   ├── context/           # Auth, MealPlanner, and Toast providers
│   ├── data/              # Static dashboard data
│   ├── hooks/             # Custom React hooks
│   ├── lib/               # Firebase, Supabase, calorie/meal analysis helpers
│   └── pages/             # Route views (Dashboard, FoodScan, Meals, Hydration, etc.)
├── firestore.rules        # Per-user Firestore security rules
├── capacitor.config.ts
├── firebase.json
└── package.json
```

## Setup & Local Development

### Prerequisites
- Node.js 20+
- npm
- Firebase project (Authentication + Firestore enabled)

### Installation

```bash
git clone https://github.com/Pratik4414/Eathealthy.git
cd Eathealthy
npm install
```

### Environment Variables

Copy `.env.example` to `.env` (never commit `.env`) and fill in your credentials:

```ini
VITE_FIREBASE_API_KEY=your_firebase_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id

# Optional Supabase meal sync
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key

# Optional companion backend API URL
VITE_BACKEND_URL=http://localhost:5000
```

### Running Locally

```bash
npm run dev
```

### Build

```bash
npm run build
```

### Firestore Rules & Firebase Hosting

```bash
npm run firebase:deploy:rules
npm run firebase:deploy:hosting
```

## Security Notes

- `firestore.rules` restricts `/users/{userId}` reads and writes to the authenticated owner (`request.auth != null && request.auth.uid == userId`).
- **Important Supabase note:** Because authentication uses Firebase Auth rather than Supabase Auth, verify that Row Level Security (RLS) policies on the Supabase `meals` table are properly scoped via a custom JWT bridge before enabling public cloud writes. Do not leave tables writable with only an unauthenticated `anon` key.

## Limitations & Known Issues

- No model evaluation script or verified accuracy benchmark is included in the repository.
- No automated frontend unit or integration tests are configured yet (only the default Capacitor Android stub test exists).
- Build/CLI packages (`firebase-tools`, `@capacitor/cli`, `tailwindcss`, `postcss`, `autoprefixer`) are currently listed under `dependencies` rather than `devDependencies`.
- Legacy/unused files (`src/pages/Profile.tsx`, `src/components/FoodScanner.tsx`) remain in the repo for future cleanup.
- Raw image screenshots are currently stored in `food dataset/`.

## Future Improvements

- Add Vitest + React Testing Library tests for meal logic, calorie intelligence, and `FoodScan`.
- Unify user authentication for Supabase RLS (or store meal history in Firestore under `users/{uid}/meals`).
- Add a model evaluation notebook/script documenting real validation accuracy and confusion matrix.
- Move build/CLI tools to `devDependencies` and configure a GitHub Actions CI build check.
