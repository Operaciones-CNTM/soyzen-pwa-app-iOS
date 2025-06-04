import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject, of } from 'rxjs';
import { catchError, tap, timeout } from 'rxjs/operators';

@Injectable({
  providedIn: 'root'
})
export class LocationService {
  // Variable fija para activar/desactivar la geolocalización en toda la aplicación
  // CAMBIAR ESTE VALOR A false PARA DESACTIVAR LA GEOLOCALIZACIÓN
  private readonly GEOLOCATION_ENABLED = false;
  
  // Por defecto asumimos que está en Venezuela hasta que se demuestre lo contrario
  private _isVenezuela = new BehaviorSubject<boolean>(true);
  public isVenezuela$ = this._isVenezuela.asObservable();
  
  private _countryName = new BehaviorSubject<string>('Venezuela');
  public countryName$ = this._countryName.asObservable();
  
  // Flag para controlar si ya se ha intentado obtener la ubicación
  private locationChecked = false;
  
  constructor(private http: HttpClient) {
    // Inicializar la ubicación inmediatamente al crear el servicio
    if (this.GEOLOCATION_ENABLED) {
      this.checkLocation();
    }
  }

  // Método público para comprobar si la geolocalización está habilitada
  get isGeoLocationEnabled(): boolean {
    return this.GEOLOCATION_ENABLED;
  }
  
  // Método público para obtener si el usuario está en Venezuela
  get isInVenezuela(): boolean {
    return this._isVenezuela.getValue();
  }
  
  // Método público para obtener el nombre del país
  get countryName(): string {
    return this._countryName.getValue();
  }
  
  // Método público para forzar una nueva verificación de ubicación
  public refreshLocation(): void {
    if (this.GEOLOCATION_ENABLED) {
      this.checkLocation();
    }
  }

  private checkLocation(): void {
    // Si ya se verificó la ubicación, no es necesario hacerlo de nuevo
    if (this.locationChecked) {
      return;
    }
    
    console.log('Verificando ubicación del usuario...');
    
    this.getIpInfo()
      .pipe(
        timeout(5000), // Timeout después de 5 segundos
        tap(response => {
          console.log('Información de ubicación recibida:', response);
        }),
        catchError(error => {
          console.error('Error al obtener la ubicación:', error);
          // En caso de error, asumimos que NO está en Venezuela
          this._isVenezuela.next(false);
          this._countryName.next('No detectado');
          this.locationChecked = true;
          return of(null);
        })
      )
      .subscribe({
        next: (response) => {
          if (response) {
            const isVE = response.country_code === 'VE';
            console.log('¿Usuario en Venezuela?', isVE, 'Código de país:', response.country_code);
            this._isVenezuela.next(isVE);
            this._countryName.next(response.country_name || 'Desconocido');
            this.locationChecked = true;
          }
        }
      });
  }

  getIpInfo(): Observable<any> {
    // Usar un servicio alternativo más confiable
    return this.http.get('https://ipapi.co/json/').pipe(
      catchError(error => {
        console.error('Error con ipapi.co, intentando con servicio alternativo', error);
        // Intentar con un servicio alternativo
        return this.http.get('https://api.ipify.org?format=json').pipe(
          catchError(error2 => {
            console.error('Error con todos los servicios de geolocalización', error2);
            return of({ country_code: 'VE', country_name: 'Venezuela (por defecto)' });
          })
        );
      })
    );
  }
} 