# Rental House Manager

Full-stack Android mobile application for managing multiple rental houses, tenants, monthly rents, advance deposits, payment history, and Excel/PDF/Word exports.

## Architecture

- **Mobile (`mobile/`)**: React Native + Expo + TypeScript + Expo Router + Zustand + Axios + Expo SecureStore / FileSystem / Sharing
- **Backend (`backend/`)**: Node.js + Express.js + TypeScript + Firebase Admin SDK + Zod + Helmet + CORS + ExcelJS + PDFKit + docx. Runs locally on port 4000 and in production on **Render Free** (`render.yaml`, region `singapore`) at https://rental-house-manager-api.onrender.com/api
- **Database (`firebase/`)**: Firebase Cloud Firestore + Firebase Authentication + Firebase Storage + Security Rules + Emulator Suite
- **Hosting**: Firebase Hosting serves the Expo web build (`mobile/dist`) at https://rental-house-manager-a05b3.web.app. Root `firebase.json`, `.firebaserc` and `package.json` hold the deploy configuration.

## Development Phases

- [x] **Phase 1**: Architecture, Windows environment check, project folder structure, Expo React Native TypeScript setup, initial Android screen
- [x] **Phase 2**: Firebase project configuration, Security Rules, Emulator Suite, and Authentication module (code ready; connect `.env` to test live)
- [x] **Phase 3**: Express.js TypeScript backend setup with Firebase Admin token verification, Zod validation, paise-safe money utilities & Axios client
- [x] **Phase 4**: House Management module (CRUD + unique transactional House IDs `H001`, `H002`...)
- [x] **Phase 5**: Tenant & Tenancy Management module (single-active-tenant enforcement & history preservation)
- [x] **Phase 6**: Monthly Rent, Partial Payments, Reversal Audit Trail, Advance Deposits & Payment History (paise-safe math)
- [x] **Phase 7**: Dashboard analytics & Reports (`/api/reports/dashboard`, `/monthly`, `/house/:id` + live mobile screens)
- [x] **Phase 8**: Excel (6 worksheets), PDF, and Word exports + Android Download & Share (verified via automated tests)
- [x] **Phase 9**: Testing guide, Render backend deployment (`render.yaml`) & Expo EAS APK/AAB build config (`eas.json`)

See [docs/TESTING_AND_DEPLOYMENT.md](docs/TESTING_AND_DEPLOYMENT.md) for exact Windows PowerShell commands to connect Firebase, deploy to Firebase Hosting + Cloud Functions (or Render), and build your Android APK/AAB.

## Deploy

- **API (Render Free):** push this repo to GitHub, then Render Dashboard → **New + → Blueprint** → choose the repo. `render.yaml` configures everything; paste your Firebase service-account JSON (single line) when prompted for `FIREBASE_SERVICE_ACCOUNT_JSON`.
- **Web app (Firebase Hosting, free):**
```powershell
npm install
npm run install:all
npm run deploy   # builds Expo web -> deploys Hosting + Firestore rules/indexes
```
- **Android app (Expo EAS):** `cd mobile; eas build -p android --profile preview` (APK) or `--profile production` (AAB for Play Store).

Full step-by-step instructions: [docs/TESTING_AND_DEPLOYMENT.md](docs/TESTING_AND_DEPLOYMENT.md).
"# rental_housemanagement" 
