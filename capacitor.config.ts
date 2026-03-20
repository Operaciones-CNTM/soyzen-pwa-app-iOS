import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.soyzen.myapp',
  appName: 'SoyZenApp',
  webDir: 'dist/soy-zen/browser',
  server:{
    hostname: 'soyzenapp.com',
    androidScheme: 'https',
    iosScheme: 'https'
  }
};

export default config;
