# FutureWealth

An offline-first, SQLite-backed **React Native** mobile application for personal wealth management, debt-free planning, goal-based SIP tracking, and safe retirement modeling (2026–2055+).

Built with **React Native 0.76.6 (TypeScript)**, **on-device SQLite**, **biometric/PIN lock**, and a **deterministic financial calculation engine** verified against baseline spreadsheet projections.

---

## Key Features

- **Home Command Center**: Active phase snapshot, debt-free countdown, emergency & corpus KPIs, goal progress bars, and upcoming action reminders with 1-tap completion.
- **72-Month Cash-Flow & SIP Tracker (2027–2032)**: Year-filtered monthly ledger tracking salary, household/chitty expenses, EMIs, emergency/insurance liquid funds, Car (SBI Arbitrage), House (Conservative Hybrid + 12-month STP + House Liquid), and Retirement MF SIPs. Supports **Actual vs. Plan** overrides that cascade forward automatically.
- **Debt & Loan Foreclosure Tracker**: Tracks all active loans, credit card EMIs, NOC collection, and the Loan 3 foreclosure schedule.
- **Goal Calculators & Kerala Property Due-Diligence**:
  - **Car Goal (Dec 2029)**: Down payment %, loan amount, and 36-month `PMT` EMI calculator.
  - **House Goal (Early 2033)**: Supports **Ready House** and **Plot + Self-Construction** modes, Kerala stamp duty & registration (10%), SBI 80% LTV check, 20-year vs. 14-year prepayment EMI, and a 6-point Kerala property legal due-diligence checklist (Data Bank, BTR *purayidam*, 30-year EC, Title/Mutation/Thandaper, KMBR/KPBR setbacks, lender clearance).
- **Retire-at-54 Engine & What-If Stress Lab (2027–2055)**:
  - Age 32–60 projection (Growth Pot, Safe Pot, EPF, NPS), Dec 2045 checkpoint (`≥ ₹3.6 Cr`), and readiness check.
  - **3-Bucket Retirement Income Engine (2049+)** with illustrative passive income and 7 withdrawal guardrails.
  - Non-destructive **Stress Lab** to test lower returns, higher inflation, lower salary growth, retiring at 55, or a smaller house budget.
- **Investments, Glide Path & Tax Rules**: 18 recommended instruments, "Avoid" list, equity/debt/gold glide path bands, and Feb–Mar ₹1.25L LTCG harvesting reminders.
- **Master Action Checklist & Notifications**: Dated checklist (2026–2055) with custom reminders and scheduled local notifications via `@notifee/react-native`.
- **Flexible Assumptions & Data Vault**: Edit any financial assumption (salary, growth, inflation, returns, goal prices, retirement year, SWR) with full audit logging, Annual January Review snapshots, and 1-tap **JSON Backup / Restore** + **CSV Export**.
- **Biometric & Device PIN Lock**: Secures the app on launch and when returning from the background using `react-native-biometrics` (with device PIN/pattern fallback and a toggle in **More → Security**).

---

## Tech Stack

- **Framework**: React Native `0.76.6` (bare CLI, TypeScript)
- **Navigation**: `@react-navigation/native`, `@react-navigation/bottom-tabs`, `@react-navigation/native-stack`
- **Database**: `@op-engineering/op-sqlite` (on-device SQLite)
- **Security**: `react-native-biometrics`
- **Notifications**: `@notifee/react-native`
- **Backup & Export**: `react-native-fs`, `react-native-share`, `react-native-document-picker`
- **Icons**: `lucide-react-native` + `react-native-svg`
- **Testing**: Node.js built-in test runner (`node --experimental-strip-types --test`) + `node:sqlite`

---

## Project Structure

```text
├── App.tsx                     # Root navigation & BiometricLockGate wrapper
├── src/
│   ├── engine/                 # Pure deterministic financial engine (math, tracker, goals, retirement, income)
│   ├── db/                     # SQLite schema, seed data, async repository & op-sqlite driver
│   ├── services/               # Biometrics, Notifee reminders, JSON/CSV backup & restore
│   ├── context/                # WealthProvider React context
│   ├── components/             # Reusable UI primitives & BiometricLockGate
│   ├── screens/                # 10 mobile screens (5 tabs + 5 stack screens)
│   ├── navigation/             # Typed React Navigation params
│   └── theme/                  # Color palette
├── tests/                      # Baseline parity, edge-case & SQLite repository tests
├── assets/                     # 1024x1024 master app icon
└── android/                    # Native Android Gradle project
```

---

## Getting Started

### Prerequisites
- Node.js `>= 18` (tested on Node `22.23.5`)
- JDK 17 & Android SDK (with NDK `26.1.10909125`)

### Install & Verify
```powershell
npm install
npm run typecheck
npm test
```

### Run on Android
```powershell
npx react-native start
# In a second terminal:
npx react-native run-android
```

### Build Standalone Release APK
```powershell
cd android
.\gradlew.bat assembleRelease
```
Output APK: `android/app/build/outputs/apk/release/app-release.apk`
