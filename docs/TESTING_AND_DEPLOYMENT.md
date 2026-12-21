# Rental House Manager — Testing & Deployment Guide (Windows PowerShell)

Follow these exact steps to test every module, deploy the web app + Express API to **Firebase Hosting + Cloud Functions**, and build your standalone Android APK / AAB so the app runs **without** your PC turned on.

---

## 1. Local Setup Checklist

### 1.1 Install Global CLIs (One Time)
```powershell
npm install -g firebase-tools eas-cli
firebase --version
eas --version
```

### 1.2 Configure Firebase Project
1. Open https://console.firebase.google.com/ → project `rental-house-manager-a05b3`.
2. **Build → Authentication → Get started → Email/Password** → Enable & Save.
3. **Build → Firestore Database** → already created in `asia-south1`.
4. **Build → Storage → Get started** *(optional, for cloud backups/attachments)*.
5. **Project settings → General → Your apps → Web (`</>`)** → copy `firebaseConfig`.
6. `mobile\.env` is already configured for this project. To recreate it:
```powershell
cd "C:\Users\acer\Downloads\Rental_House_Manager\mobile"
Copy-Item .env.example .env
notepad .env
```
Paste all 6 `EXPO_PUBLIC_FIREBASE_*` values and set `EXPO_PUBLIC_API_URL=https://rental-house-manager-a05b3.web.app/api`.

### 1.3 Deploy Firestore Rules & Indexes
The root `firebase.json` and `.firebaserc` are already configured for `rental-house-manager-a05b3`:
```powershell
cd "C:\Users\acer\Downloads\Rental_House_Manager"
npx firebase login
npm run deploy:rules
```
*(Optional Storage rules: `npx firebase deploy --only storage` — only if Storage is enabled.)*

### 1.4 Local Development & Firebase Emulator Suite
- **Local backend + Expo dev server (classic localhost loop):** keep `EXPO_PUBLIC_API_URL=http://127.0.0.1:4000/api` in `mobile\.env`, then in two terminals run `npm --prefix backend run dev` and `npm --prefix mobile start`. Backend settings live in `backend\.env.dev` (copy from `backend\.env.example`; `.env.dev` is used instead of `.env` because the Firebase CLI rejects reserved keys like `PORT` / `FIREBASE_*` in a functions-source `.env`).
- **Firebase Emulator Suite (Hosting + Functions):**
```powershell
cd "C:\Users\acer\Downloads\Rental_House_Manager"
npm run serve
```
- Emulator web app + API: `http://127.0.0.1:5000` (health: `http://127.0.0.1:5000/api/health`)
- Emulator UI: `http://127.0.0.1:4000`
- For full emulator data isolation set in `backend\.env.dev`: `USE_FIREBASE_EMULATOR=true` and `FIREBASE_PROJECT_ID=demo-rental-house-manager`, and in `mobile\.env`: `EXPO_PUBLIC_USE_FIREBASE_EMULATOR=true` and `EXPO_PUBLIC_FIREBASE_EMULATOR_HOST=<YOUR_PC_WIFI_IPV4>` (find using `ipconfig`)

---

## 2. Deploy (Free): Firebase Hosting (web) + Render (API)

Architecture:
- **Frontend (web app + Android app UI)**: Expo app (`mobile/`). The web build is deployed to **Firebase Hosting** (free Spark plan): `https://rental-house-manager-a05b3.web.app`. The Android app is built from the same code with Expo EAS (section 3).
- **Backend API**: Express server (`backend/`) deployed to **Render Free** using `render.yaml` (`rootDir: backend`, `plan: free`, `region: singapore`, health check `/api/health`). Expected URL: `https://rental-house-manager-api.onrender.com/api`.
- **Database/Auth**: Firebase Auth + Cloud Firestore (`asia-south1`), accessed by the API with a Firebase Admin service account.

> Render Free sleeps after 15 minutes without traffic; the next request takes ~30–60 seconds to wake up. The mobile app's API timeout is 60 seconds, so the first request after idle may take a while but normally completes — if it still fails, wait a few seconds and retry.

### 2.1 Deploy the API to Render
1. Create a **private** GitHub repo (e.g. `rental-house-manager`) and push this project to it (from the project root; `.env` / `.env.dev` / service-account files are gitignored):
```powershell
cd "C:\Users\acer\Downloads\Rental_House_Manager"
git add .
git status   # confirm no .env, .env.dev or *adminsdk*.json files are staged
git commit -m "Rental House Manager"
git remote add origin https://github.com/<YOUR_USERNAME>/rental-house-manager.git
git branch -M main
git push -u origin main
```
2. Sign in at https://dashboard.render.com (GitHub login, **Hobby** workspace, no card required) → **New + → Blueprint** → select the repo. Render reads `render.yaml` automatically.
3. When prompted for `FIREBASE_SERVICE_ACCOUNT_JSON`, paste the service-account key as a **single line**. To copy it to the clipboard:
```powershell
Get-Content "C:\FirebaseKeys\rental-admin.json" -Raw | ConvertFrom-Json | ConvertTo-Json -Compress | Set-Clipboard
```
4. Click **Apply / Deploy**. Wait for the first build (`npm install --include=dev && npm run build`, then `npm start`). The service URL should be `https://rental-house-manager-api.onrender.com` (if Render assigns a different name, use that URL instead in section 2.3).
5. Verify the API (first call may take ~60 s while the free instance wakes up):
```powershell
Invoke-RestMethod "https://rental-house-manager-api.onrender.com/api/health"
```
Expected: `status: "ok"`, `firebaseAdminReady: true`, `firebaseMode: "service-account"`.

### 2.2 Deploy the web frontend to Firebase Hosting
Root files: `firebase.json` (Hosting public `mobile/dist`, SPA fallback to `/index.html`, Firestore rules/indexes), `.firebaserc` (project `rental-house-manager-a05b3`), root `package.json` scripts.
```powershell
cd "C:\Users\acer\Downloads\Rental_House_Manager"
npm install            # root: installs firebase-tools locally
npm run deploy:hosting # builds Expo web -> mobile/dist -> Firebase Hosting
npm run deploy:rules   # Firestore rules + indexes (already deployed)
```
Open: **https://rental-house-manager-a05b3.web.app**

### 2.3 Point the app at the live Render API
`mobile\.env` (used by both the web build and Android builds) is already configured:
```env
EXPO_PUBLIC_API_URL=https://rental-house-manager-api.onrender.com/api
EXPO_PUBLIC_USE_FIREBASE_EMULATOR=false
```
If Render gives you a different service URL, update `EXPO_PUBLIC_API_URL`, add your Hosting origin to `CORS_ORIGINS` in Render → service → Environment, then run `npm run deploy:hosting` again (and rebuild the APK). The default `.web.app` / `.firebaseapp.com` origins are already allowed via `CORS_ORIGINS` and are also auto-allowed in `backend/src/app.ts`.

### 2.4 Local development
- **Backend on localhost:** `npm --prefix backend run dev` (port 4000, uses `backend/.env.dev` copied from `backend/.env.example`). For the Expo dev server set `EXPO_PUBLIC_API_URL=http://127.0.0.1:4000/api` (or your PC's Wi-Fi IP for a physical phone) in `mobile\.env`.
- **Web on Firebase Hosting emulator:** `npm run serve:web` → `http://127.0.0.1:5000`.

---

## 3. Build Standalone Android APK & AAB (Expo EAS)

1. Make sure `mobile\.env` points to your **live Render API** (already set):
```env
EXPO_PUBLIC_API_URL=https://rental-house-manager-api.onrender.com/api
EXPO_PUBLIC_USE_FIREBASE_EMULATOR=false
```
2. Log in to Expo and configure EAS (CLI is already installed and logged in as `surya158`):
```powershell
cd "C:\Users\acer\Downloads\Rental_House_Manager\mobile"
eas login
eas build:configure
```
3. Store your production `EXPO_PUBLIC_*` variables in EAS Environment Variables (via Expo dashboard → Project → Environment variables, or `eas env:create`), since `.env` is ignored by Git!
4. **Build installable Android APK (for direct testing on your phone):**
```powershell
eas build -p android --profile preview
```
When complete, download the `.apk` link directly on your Android phone and install it. The app now works anywhere without your PC turned on.
5. **Build Android App Bundle (AAB for Google Play Store):**
```powershell
eas build -p android --profile production
```

---

## 4. End-to-End QA Test Matrix (Section 19)

| Module | Test Case | Expected Result |
| :--- | :--- | :--- |
| **Auth** | Register new user | Account created in Firebase Auth + `users/{uid}` created in Firestore |
| **Auth** | Close & reopen app | User remains signed in (AsyncStorage persistence) |
| **Auth** | Forgot password | Reset email received from Firebase |
| **Auth** | Logout | Redirected to Login; protected tabs blocked |
| **Security** | Call `/api/houses` without token | Returns `401 Unauthorized` |
| **Security** | User B tries reading User A's house ID | Returns `404` / `403` (strict per-user isolation) |
| **Houses** | Add House A & House B (blank ID) | Auto-generates unique `H001`, `H002` |
| **Houses** | Add duplicate custom ID `H001` | Rejected with `409 Conflict` |
| **Houses** | Archive occupied house | Blocked until active tenant moves out |
| **Tenants** | Add tenant Arun to `H001` (advance ₹50,000) | Creates `T001`, tenancy, `ADV-001` entry; `H001` becomes `Occupied` |
| **Tenants** | Try adding 2nd active tenant to `H001` | Blocked with `409 Conflict` |
| **Tenants** | Move out Arun | `H001` becomes `Vacant`; tenancy marked `Ended`; all history preserved |
| **Rent** | Create Jan 2026 rent for `H001` (₹8,000) | Creates `RENT-001`; duplicate Jan 2026 blocked (`409`) |
| **Rent** | Pay ₹5,000 on `2026-02-02` for Jan 2026 rent | `paymentDate` is Feb 2, linked to January 2026; status `Partially Paid`; balance ₹3,000 |
| **Rent** | Pay remaining ₹3,000 | Status becomes `Paid`; balance ₹0; both payment entries retained |
| **Rent** | Reverse a payment entry | Creates `REV-*` entry with reason; balance recalculated; original retained |
| **Advance** | Record ₹10,000 refund | New `ADV-*` entry; balance ₹40,000 (never auto-deducted from rent) |
| **Advance** | Attempt refund > current balance | Rejected with `400 Bad Request` |
| **Dashboard** | Switch month/year & house pills | All KPIs recalculate live from Firestore |
| **Exports** | Export Complete Excel (`.xlsx`) | Opens cleanly in Excel/Sheets with **6 exact worksheets**, frozen row 1, filters, ₹ formatting, zero merged cells, accurate totals |
| **Exports** | Export PDF (`.pdf`) | Opens cleanly on Android A4 layout with totals and page numbers |
| **Exports** | Export Word (`.docx`) | Opens cleanly with headings, separated tables, and totals |
