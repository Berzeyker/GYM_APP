import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.opengym.tracker',
  appName: 'openGym Tracker',
  webDir: 'www',
  server: {
    androidScheme: 'https',
  },
};

export default config;
