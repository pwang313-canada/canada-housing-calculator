# canada-housing-calculator

A React Native Expo app built with Expo SDK 55.0.0

## Features

- ✅ React Native Expo SDK 55.0.0
- ✅ TypeScript support
- ✅ React Navigation (Stack & Bottom Tabs)
- ✅ React Native Paper UI components
- ✅ Zustand state management
- ✅ Axios HTTP client
- ✅ Expo Camera support
- ✅ Expo Image Picker
- ✅ Expo Notifications
- ✅ Expo Updates

## Getting Started

### Prerequisites

- Node.js 18 or higher
- npm or yarn
- Expo CLI
- iOS Simulator (for iOS development) or Android Emulator (for Android development)
- Expo Go app on your physical device (for testing)

### Installation

1. Clone the repository
```bash
cd canada-housing-calculator
```

2. Install dependencies
```bash
npm install
```

3. Start the development server
```bash
npx expo start
```

### Running the app

- **iOS:** Press `i` in the terminal or run `npx expo start --ios`
- **Android:** Press `a` in the terminal or run `npx expo start --android`
- **Web:** Press `w` in the terminal or run `npx expo start --web`

### Building for Production

#### Android (APK)
```bash
eas build -p android --profile preview
```

#### Android (AAB for Play Store)
```bash
eas build -p android --profile production
```

#### iOS (for App Store)
```bash
eas build -p ios --profile production
```

## Project Structure

```
canada-housing-calculator/
├── src/
│   ├── components/     # Reusable components
│   ├── screens/        # Screen components
│   ├── navigation/     # Navigation configuration
│   ├── services/       # API and external services
│   ├── store/          # Zustand stores
│   ├── utils/          # Utility functions
│   ├── hooks/          # Custom hooks
│   ├── theme/          # Theme configuration
│   └── types/          # TypeScript type definitions
├── assets/             # Images, fonts, etc.
├── App.tsx             # Main app component
├── app.json            # Expo configuration
└── package.json        # Dependencies
```

## Publishing to App Stores

### Google Play Store
1. Generate an Android App Bundle (AAB):
   ```bash
   eas build -p android --profile production
   ```
2. Upload the AAB to Google Play Console
3. Complete the store listing and release

### Apple App Store
1. Generate an iOS build:
   ```bash
   eas build -p ios --profile production
   ```
2. Upload to App Store Connect
3. Complete the app information and submit for review

## License

MIT
# canada-housing-calculator
