import type { CapacitorConfig } from '@capacitor/cli';

// ============================================================
// CONFIGURATION MODES
// ============================================================
// DEV (LAN):    npm run dev:lan     → points to http://192.168.x.x
// DEV (TUNNEL): npm run dev:tunnel  → points to https://xxxx.ngrok.io
// PRODUCTION:   npm run prod        → points to https://yourdomain.com
//
// The `server.url` below is updated by scripts/set-dev-url.js
// When server.url is set, Capacitor loads that URL instead of
// the local www/ folder.
// ============================================================

const config: CapacitorConfig = {
  appId: 'com.anuraoptical.app',
  appName: 'Anura Optical',
  webDir: 'www',

  server: {
    url: 'https://purekosma.com',
  },

  plugins: {
    SplashScreen: {
      launchShowDuration: 2000,
      launchAutoHide: true,
      backgroundColor: '#ffffff',
      showSpinner: false,
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#ffffff',
    },
  },

  // Android-specific settings
  android: {
    allowMixedContent: true, // allow HTTP resources if needed during dev
  },

  // iOS-specific settings
  ios: {
    contentInset: 'automatic',
    preferredContentMode: 'mobile',
  },
};

export default config;
