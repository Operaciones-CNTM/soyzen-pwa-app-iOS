import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.soyzen.myapp",
  appName: "SoyZen",
  webDir: "dist/soy-zen/browser",
  server: {
    hostname: "soyzenapp.com",
    androidScheme: "https",
    iosScheme: "https",
    //cleartext: true
  },
};

export default config;
