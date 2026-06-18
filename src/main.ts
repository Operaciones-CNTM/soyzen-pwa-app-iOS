import { bootstrapApplication } from "@angular/platform-browser";
import { appConfig } from "./app/app.config";
import { AppComponent } from "./app/app.component";
import { register as registerSwiperElements } from "swiper/element/bundle";
import {
  AppConfigService,
  InitialData,
} from "./app/services/app-config.service";
import { Observable } from "rxjs";

export function initializeAppFactory(
  configService: AppConfigService
): () => Observable<InitialData> {
  return () => configService.loadInitialData();
}

registerSwiperElements();
bootstrapApplication(AppComponent, appConfig).catch((err) =>
  console.error(err)
);
