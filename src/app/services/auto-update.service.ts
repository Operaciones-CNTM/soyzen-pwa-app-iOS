import { Injectable, inject, signal } from '@angular/core';
import { SwUpdate, VersionReadyEvent } from '@angular/service-worker';
import { filter, map } from 'rxjs/operators';
import { Observable, interval } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class AutoUpdateService {
  private swUpdate = inject(SwUpdate);
  private initialized = signal(false);

  /**
   * Observable que emite cuando hay una nueva versión disponible
   */
  get updateAvailable$(): Observable<VersionReadyEvent> {
    return this.swUpdate.versionUpdates.pipe(
      filter((evt): evt is VersionReadyEvent => evt.type === 'VERSION_READY'),
      map((evt) => evt)
    );
  }

  /**
   * Inicializa el servicio de actualización automática
   */
  public initialize(): void {
    if (!this.initialized() && this.swUpdate.isEnabled) {
      this.initializeAutoUpdate();
      this.initialized.set(true);
    }
  }

  /**
   * Fuerza una verificación manual de actualizaciones
   */
  public forceUpdate(): void {
    if (this.swUpdate.isEnabled) {
      this.checkForUpdate();
    }
  }

  /**
   * Limpia el cache y fuerza recarga (para casos extremos)
   */
  public clearCacheAndReload(): void {
    if ('caches' in window) {
      caches.keys().then(names => {
        Promise.all(
          names.map(name => caches.delete(name))
        ).then(() => {
          location.reload();
        });
      });
    } else {
      location.reload();
    }
  }

  /**
   * Inicializa el sistema de actualización automática
   */
  private initializeAutoUpdate(): void {
    interval(30 * 1000).subscribe(() => {
      this.checkForUpdate();
    });

    this.checkForUpdate();

    this.updateAvailable$.subscribe(() => {
      this.activateUpdateAutomatically();
    });
  }

  /**
   * Verifica si hay actualizaciones disponibles
   */
  private checkForUpdate(): void {
    this.swUpdate.checkForUpdate().catch(err => {
      console.warn('Error verificando actualizaciones:', err);
    });
  }

  /**
   * Activa la actualización automáticamente sin preguntar al usuario
   */
  private activateUpdateAutomatically(): void {
    console.log('Nueva versión detectada, actualizando automáticamente...');
    
    this.swUpdate.activateUpdate().then(() => {
      console.log('Actualización aplicada, recargando página...');

      setTimeout(() => {
        window.location.reload();
      }, 500);
    }).catch(err => {
      console.error('Error activando actualización:', err);
    });
  }
}
