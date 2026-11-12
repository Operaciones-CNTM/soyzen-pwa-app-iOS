import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, of } from 'rxjs';
import { catchError, map, tap, timeout } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { ContentFeaturesService } from './content-features.service';

interface ContentFeaturesResponse {
  localization?: boolean;
  /** Ausente en versiones anteriores de la API: equivale a `null`. */
  suggestedLanguage?: string | null;
}

interface ContentFeatures {
  localization: boolean;
  suggestedLanguage: unknown;
}

const FEATURES_OFF: ContentFeatures = { localization: false, suggestedLanguage: null };

/** Tiempo máximo de espera: si la API no responde, el multilenguaje queda apagado. */
const FEATURES_TIMEOUT_MS = 5000;

/**
 * Pide a la API qué funciones de contenido son públicas. Así el multilenguaje
 * se enciende en web y en la APK cambiando una variable de la API, sin publicar
 * una versión nueva de la app.
 */
@Injectable({
  providedIn: 'root'
})
export class ContentFeaturesLoaderService {
  private readonly http = inject(HttpClient);
  private readonly contentFeatures = inject(ContentFeaturesService);

  load(): Observable<boolean> {
    return this.http.get<ContentFeaturesResponse>(`${environment.apiUrl}/content-features`).pipe(
      timeout(FEATURES_TIMEOUT_MS),
      map((response): ContentFeatures => {
        const localization = response?.localization === true;
        return {
          localization,
          suggestedLanguage: localization ? response?.suggestedLanguage ?? null : null,
        };
      }),
      catchError(() => of(FEATURES_OFF)),
      // El idioma sugerido se guarda antes de encender: quien reaccione al
      // encendido (WeglotLanguageService.init) ya lo encuentra.
      tap(({ localization, suggestedLanguage }) => {
        this.contentFeatures.setSuggestedLanguage(suggestedLanguage);
        this.contentFeatures.setLocalizationEnabled(localization);
      }),
      map(({ localization }) => localization),
    );
  }
}
