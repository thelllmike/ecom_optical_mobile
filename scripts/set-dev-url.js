#!/usr/bin/env node

// ============================================================
// set-dev-url.js — Switch capacitor.config.ts between modes
//
// USAGE:
//   node scripts/set-dev-url.js lan                              → http://<LAN_IP>
//   node scripts/set-dev-url.js lan 192.168.1.50                 → http://192.168.1.50
//   node scripts/set-dev-url.js tunnel                           → prompts for ngrok URL
//   node scripts/set-dev-url.js tunnel https://xxx.ngrok-free.app → uses that URL
//   node scripts/set-dev-url.js prod                             → removes server block
//   node scripts/set-dev-url.js prod https://www.anuraoptical.com → points to live domain
//
// APPROACH:
//   Instead of regex-replacing parts of the config (fragile),
//   this script writes the ENTIRE capacitor.config.ts from a
//   template every time. This guarantees valid TypeScript output.
// ============================================================

const fs = require('fs');
const path = require('path');
const os = require('os');
const readline = require('readline');

const CONFIG_PATH = path.join(__dirname, '..', 'capacitor.config.ts');

// ────────────────────────────────────────────────────────────
// Template — the full capacitor.config.ts content
// ────────────────────────────────────────────────────────────
function buildConfig(serverBlock) {
  return `import type { CapacitorConfig } from '@capacitor/cli';

// ============================================================
// CONFIGURATION MODES
// ============================================================
// DEV (LAN):    npm run dev:lan     → points to http://192.168.x.x
// DEV (TUNNEL): npm run dev:tunnel  → points to https://xxxx.ngrok.io
// PRODUCTION:   npm run prod        → points to https://yourdomain.com
//
// The \`server.url\` below is updated by scripts/set-dev-url.js
// When server.url is set, Capacitor loads that URL instead of
// the local www/ folder.
// ============================================================

const config: CapacitorConfig = {
  appId: 'com.anuraoptical.app',
  appName: 'Anura Optical',
  webDir: 'www',
${serverBlock}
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
`;
}

// ────────────────────────────────────────────────────────────
// Helpers
// ────────────────────────────────────────────────────────────
function getLanIp() {
  const nets = os.networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const net of nets[name]) {
      if (net.family === 'IPv4' && !net.internal) {
        return net.address;
      }
    }
  }
  return null;
}

function ask(question) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

// ────────────────────────────────────────────────────────────
// Main
// ────────────────────────────────────────────────────────────
async function main() {
  const mode = process.argv[2];
  if (!mode) {
    console.log('Usage: node scripts/set-dev-url.js <lan|tunnel|prod> [url]');
    process.exit(1);
  }

  let serverBlock = '';

  switch (mode) {
    case 'lan': {
      let ip = process.argv[3] || getLanIp();
      if (!ip) {
        console.error('ERROR: Could not detect LAN IP. Are you on Wi-Fi?');
        console.error('TIP:   Pass your IP manually:  node scripts/set-dev-url.js lan 192.168.1.50');
        process.exit(1);
      }
      const url = `http://${ip}`;
      serverBlock = [
        '',
        '  server: {',
        `    url: '${url}',`,
        '    cleartext: true,',
        '  },',
        '',
      ].join('\n');

      console.log('');
      console.log('  MODE: LAN Development');
      console.log(`  URL:  ${url}`);
      console.log('  NOTE: Phone must be on same Wi-Fi as this Mac');
      console.log('');
      break;
    }

    case 'tunnel': {
      let url = process.argv[3];
      if (!url) {
        url = await ask('Enter your ngrok HTTPS URL (e.g. https://xxxx.ngrok-free.app): ');
      }
      if (!url.startsWith('https://')) {
        console.error('ERROR: Tunnel URL must start with https://');
        process.exit(1);
      }
      serverBlock = [
        '',
        '  server: {',
        `    url: '${url}',`,
        '  },',
        '',
      ].join('\n');

      console.log('');
      console.log('  MODE: HTTPS Tunnel Development');
      console.log(`  URL:  ${url}`);
      console.log('');
      break;
    }

    case 'prod': {
      const url = process.argv[3] || '';
      if (url) {
        serverBlock = [
          '',
          '  server: {',
          `    url: '${url}',`,
          '  },',
          '',
        ].join('\n');
        console.log('');
        console.log('  MODE: Production');
        console.log(`  URL:  ${url}`);
        console.log('');
      } else {
        // No server block at all — Capacitor serves local www/
        serverBlock = '\n';
        console.log('');
        console.log('  MODE: Production (local www/ folder)');
        console.log('  TIP:  Pass your domain: node scripts/set-dev-url.js prod https://www.anuraoptical.com');
        console.log('');
      }
      break;
    }

    default:
      console.error(`Unknown mode: ${mode}. Use lan, tunnel, or prod.`);
      process.exit(1);
  }

  const newConfig = buildConfig(serverBlock);
  fs.writeFileSync(CONFIG_PATH, newConfig, 'utf-8');
  console.log('  ✅ capacitor.config.ts updated successfully.');
  console.log('');
}

main();
