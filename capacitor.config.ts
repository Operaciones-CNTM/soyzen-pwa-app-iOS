import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.soyzen.app",
  appName: "SoyZen",
  webDir: "dist/soy-zen/browser",
  server: {
    hostname: "soyzenapp.com",
    androidScheme: "https",
    // iOS no permite iosScheme https (reservado). Default capacitor → origin capacitor://soyzenapp.com
    cleartext: true,
  },
  plugins: {
    // Bypass CORS del WKWebView: fetch/XHR van por URLSession nativo.
    CapacitorHttp: {
      enabled: true,
    },
    PushNotifications: {
      presentationOptions: ["badge", "sound", "alert"],
    },
    SystemBars: {
      style: "DARK",
    },
  },
};

export default config;
