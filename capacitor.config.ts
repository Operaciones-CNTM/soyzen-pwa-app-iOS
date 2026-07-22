import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.soyzen.myapp",
  appName: "SoyZen",
  webDir: "dist/soy-zen/browser",
  server: {
    hostname: "soyzenapp.com",
    androidScheme: "https",
    iosScheme: "https",
    // requiere agregar android:usesCleartextTraffic="true" en AndroidManifest.xml
    cleartext: true,
  },
  plugins: {
    PushNotifications: {
      presentationOptions: ["badge", "sound", "alert"],
    },
    // Iconos claros sobre status bar verde de marca
    SystemBars: {
      style: "DARK",
    },
  },
};

export default config;
