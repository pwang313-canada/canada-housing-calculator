# Canada Housing Calculator

A React Native Expo app (SDK 55) that compares buying vs. renting a home in Canada,
with location-based cost data for 10 major Canadian cities and a net-worth projection chart.

## Screens

- **Home** — entry point with links to the three tools
- **Buy** — mortgage payment, property tax, insurance, utilities, maintenance, condo fees,
  upfront closing costs, and 5/10/20-year cost projections
- **Rent** — monthly rent breakdown, security deposit, and 5/10/20-year projections with
  annual rent increases
- **Compare** — buy-vs-rent net-worth comparison with investment opportunity cost,
  break-even analysis, a 20-year projection chart, and tap-for-details drill-downs

## Project structure

```
App.tsx                    Entry — providers + navigation
index.js                   Registers the root component (resolves ./App -> App.tsx)
src/
  navigation/AppNavigator.tsx   Bottom tabs: Home / Buy / Rent / Compare
  screens/                      HomeScreen, BuyingCalculator, RentingCalculator, ComparisonResults
  services/
    calculator.ts            All financial math (mortgage, amortization, rent vs buy)
    locationData.ts          Per-city cost data (tax rates, utilities, insurance, ...)
  utils/format.ts            Currency / number formatting helpers
  theme/theme.ts             react-native-paper theme
  types/                     housing.ts (domain types), navigation.ts (nav params)
```

## Key implementation notes

- **Canadian mortgage math**: monthly rate is derived from semi-annual compounding,
  `(1 + i/2)^(1/6) - 1`, via `toCanadianMonthlyRate()` in `src/services/calculator.ts`.
- **Land transfer tax** is currently a flat 2% of purchase price (`calculateBuying`).
  Real LTT is marginal/tiered per province (plus Toronto's extra LTT) — a good next improvement.
- The Compare screen's chart computes an exact net-worth value per labeled year using the
  same engine functions as the table — no interpolation.

## Getting started

### Prerequisites

- Node.js 18+, npm, Expo CLI
- iOS Simulator / Android Emulator, or the Expo Go app on a physical device

### Installation

```bash
npm install
npx expo start
```

After changing dependencies, run `npx expo install --fix`.

### Builds

```bash
npm run build:android   # eas build -p android
npm run build:ios       # eas build -p ios
```

Before your first EAS build, replace `extra.eas.projectId` in `app.json`
(currently `"your-project-id-here"`) with your real Expo project ID.

### Lint / format

```bash
npm run lint
npm run format
```
