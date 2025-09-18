import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject, of } from 'rxjs';
import { catchError, timeout, map } from 'rxjs/operators';

export interface LocationData { isVenezuela: boolean, countryName: string, countryCode: string };
export interface IpInfo {
  ip?: string;
  network?: string;
  version?: string;
  city?: string;
  region?: string;
  region_code?: string;
  country?: string;
  country_name: string;
  country_code: string;
  country_code_iso3?: string;
  country_capital?: string;
  country_tld?: string;
  continent_code?: string;
  in_eu?: boolean;
  postal?: string | null;
  latitude?: number;
  longitude?: number;
  timezone?: string;
  utc_offset?: string;
  country_calling_code?: string;
  currency?: string;
  currency_name?: string;
  languages?: string;
  country_area?: number;
  country_population?: number;
  asn?: string;
  org?: string;
}

@Injectable({
  providedIn: 'root'
})
export class LocationService {
  // Variable fija para activar/desactivar la geolocalización en toda la aplicación
  // CAMBIAR ESTE VALOR A false PARA DESACTIVAR LA GEOLOCALIZACIÓN
  private readonly GEOLOCATION_ENABLED = true;
  
  // Por defecto asumimos que está en Venezuela hasta que se demuestre lo contrario
  private _isVenezuela = new BehaviorSubject<boolean>(true);
  public isVenezuela$ = this._isVenezuela.asObservable();
  
  private _countryName = new BehaviorSubject<string>('Venezuela');
  public countryName$ = this._countryName.asObservable();

   private _countryCode = new BehaviorSubject<string>('VE');
  public countryCode$ = this._countryCode.asObservable();
  
  // Flag para controlar si ya se ha intentado obtener la ubicación
  private locationChecked = false;
  
  constructor(private http: HttpClient) {
    /*if (this.GEOLOCATION_ENABLED) {
      this.refreshLocation().subscribe();
    }*/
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

  get countryCodeValue(): string {
    return this._countryCode.getValue();
  }
  
  // Método público para forzar una nueva verificación de ubicación
  public refreshLocation(): Observable<LocationData> {
    if (this.GEOLOCATION_ENABLED) {
      this.locationChecked = false;
      return this.checkLocation();
    }

    return of({isVenezuela: true, countryName: 'Venezuela', countryCode: 'VE'});
  }

  checkLocation(): Observable<LocationData> {
    if (this.locationChecked) {
      return of({
        isVenezuela: this._isVenezuela.getValue() || true,
        countryName: this._countryName.getValue() || 'Venezuela',
        countryCode: this._countryCode.getValue() || 'VE',
      });
    }
    
    return this.getIpInfo()
      .pipe(
        timeout(5000),
        map(response => {
          let isVE = true;
          let countryName = 'Venezuela';
          let countryCode = 'VE';
          
          if (response) {
            isVE = response.country_code === 'VE';
            countryName = response.country_name || 'Desconocido';
            countryCode = response.country_code;
            
            this._isVenezuela.next(isVE);
            this._countryName.next(countryName);
            this._countryCode.next(countryCode);
            this.locationChecked = true;
          }
          
          return { isVenezuela: isVE, countryName, countryCode };
        }),
        catchError(error => {
          console.error('Error al obtener la ubicación:', error);
          const errorValues = { isVenezuela: true, countryName: 'No detectado', countryCode: 'WW' };
          this._isVenezuela.next(errorValues.isVenezuela);
          this._countryName.next(errorValues.countryName);
          this.locationChecked = true;
          return of(errorValues);
        })
      );
  }

  getIpInfo(): Observable<IpInfo> {
    // Usar un servicio alternativo más confiable
    return this.http.get<IpInfo>('https://ipapi.co/json/').pipe(
      catchError(error => {
        console.error('Error con ipapi.co, intentando con servicio alternativo', error);
        // Intentar con un servicio alternativo
        return this.http.get<IpInfo>('https://api.ipify.org?format=json').pipe(
          catchError(error2 => {
            console.error('Error con todos los servicios de geolocalización', error2);
            return of({ country_code: 'VE', country_name: 'Venezuela (por defecto)' });
          })
        );
      })
    );
  }
} 