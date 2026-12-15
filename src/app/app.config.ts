import { APP_INITIALIZER, ApplicationConfig, importProvidersFrom, isDevMode } from '@angular/core';
import {
  InMemoryScrollingFeature,
  InMemoryScrollingOptions,
  provideRouter,
  withComponentInputBinding,
  withInMemoryScrolling,
  withViewTransitions,
  withRouterConfig,
  UrlSerializer,
} from '@angular/router';
import { routes } from './app.routes';
import { provideAnimations } from '@angular/platform-browser/animations';
import { HttpClientModule } from '@angular/common/http';
import { jwtInterceptor } from './shared/jwt.interceptor';
import { contentLanguageInterceptor } from './shared/content-language.interceptor';
import { contentCountryInterceptor } from './shared/content-country.interceptor';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideServiceWorker } from '@angular/service-worker';
import { registerLocaleData } from '@angular/common';
import localeEs from '@angular/common/locales/es';
// Firebase imports
import { provideFirebaseApp, initializeApp, getApp } from '@angular/fire/app';
import {
  provideAuth,
  getAuth,
  initializeAuth,
  indexedDBLocalPersistence,
} from '@angular/fire/auth';
import { Capacitor } from '@capacitor/core';
import { environment } from '../environments/environment';
import { AppConfigService } from './services/app-config.service';
import { initializeAppFactory } from '../main';
import { TrailingSlashUrlSerializer } from './shared/utils/trailing-slash-url.serializer';

registerLocaleData(localeEs);

const scrollConfig: InMemoryScrollingOptions = {
  scrollPositionRestoration: 'top',
  anchorScrolling: 'enabled',
};
const inMemoryScrollingFeature: InMemoryScrollingFeature =
  withInMemoryScrolling(scrollConfig);
export const appConfig: ApplicationConfig = {
  providers: [
    { provide: UrlSerializer, useClass: TrailingSlashUrlSerializer },
    provideRouter(routes,
      withComponentInputBinding(),
      withViewTransitions(),
      withRouterConfig({
        paramsInheritanceStrategy: 'always',
        urlUpdateStrategy: 'eager',
      }),
      // withHashLocation(),
      inMemoryScrollingFeature
    ),
    provideAnimations(),
    importProvidersFrom(HttpClientModule),
    // Sin withFetch(): en Capacitor iOS (WKWebView) fetch suele fallar con "Load failed".
    // XHR es el path estable también usado bien en Android WebView.
    provideHttpClient(withInterceptors([
      jwtInterceptor,
      contentLanguageInterceptor,
      contentCountryInterceptor,
    ])),
    {
      provide: APP_INITIALIZER,
      useFactory: initializeAppFactory,
      deps: [AppConfigService],
      multi: true
    },
    provideServiceWorker('ngsw-worker.js', {
        enabled: !isDevMode(),
        registrationStrategy: 'registerWhenStable:30000'
    }),
    // Firebase providers
    provideFirebaseApp(() => initializeApp(environment.firebaseConfig)),
    provideAuth(() => {
      // WKWebView: default Auth persistence can leave signIn* promises hanging.
      if (Capacitor.isNativePlatform()) {
        return initializeAuth(getApp(), {
          persistence: indexedDBLocalPersistence,
        });
      }
      return getAuth();
    }),
  ],
};
