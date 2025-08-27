import { bootstrapApplication } from "@angular/platform-browser";
import { appConfig } from "./app/app.config";
import { AppComponent } from "./app/app.component";
import { register as registerSwiperElements } from "swiper/element/bundle";
import {
  AppConfigService,
  InitialData,
} from "./app/services/app-config.service";
import { Observable } from "rxjs";

// clevertap.privacy.push({optOut: false}); // Set the flag to true, if the user of the device opts out of sharing their data
// clevertap.privacy.push({useIP: false});  // Set the flag to true, if the user agrees to share their IP data
// clevertap.init(environment.clevertap); // Replace with values applicable to you. Refer below

// clevertap.notifications.push({
//   titleText: " ",
//   bodyText: " ",
//   okButtonText: "OK",
//   rejectButtonText: "Cancel",
//   serviceWorkerPath: "/clevertap_sw.js"
// });

export function initializeAppFactory(
  configService: AppConfigService
): () => Observable<InitialData> {
  return () => configService.loadInitialData();
}

registerSwiperElements();
bootstrapApplication(AppComponent, appConfig).catch((err) =>
  console.error(err)
);
