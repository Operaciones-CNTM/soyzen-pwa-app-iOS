import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject, of } from 'rxjs';
import { catchError, timeout, map } from 'rxjs/operators';
import { ContentCountryService } from './content-country.service';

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
  
  // Override para desarrollo - permite forzar un país específico
  // EJEMPLO: 'PE' para Perú, 'CO' para Colombia, etc. null para detección automática
  private readonly DEV_COUNTRY_OVERRIDE: string | null = null;
  
  // Por defecto asumimos que está en Venezuela hasta que se demuestre lo contrario
  private _isVenezuela = new BehaviorSubject<boolean>(true);
  public isVenezuela$ = this._isVenezuela.asObservable();
  
  private _countryName = new BehaviorSubject<string>('Venezuela');
  public countryName$ = this._countryName.asObservable();

   private _countryCode = new BehaviorSubject<string>('VE');
  public countryCode$ = this._countryCode.asObservable();
  
  // Flag para controlar si ya se ha intentado obtener la ubicación
  private locationChecked = false;

  private readonly contentCountryService = inject(ContentCountryService);

  // Respuesta usada cuando fallan todos los servicios; no es un país resuelto de verdad
  private readonly fallbackIpInfo: IpInfo = { country_code: 'VE', country_name: 'Venezuela (por defecto)' };
  
  constructor(private http: HttpClient) {
    if (this.GEOLOCATION_ENABLED) {
      this.refreshLocation().subscribe();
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

  // Método para forzar detección inmediata (como en login)
  public detectCountryNow(): Observable<LocationData> {
    // Resetear el flag de ubicación verificada para forzar nueva detección
    this.locationChecked = false;
    return this.checkLocation();
  }

  checkLocation(): Observable<LocationData> {
    // Si hay un override de desarrollo, usarlo directamente
    if (this.DEV_COUNTRY_OVERRIDE) {
      const overrideCountryName = this.getCountryNameFromCode(this.DEV_COUNTRY_OVERRIDE);
      const isVE = this.DEV_COUNTRY_OVERRIDE === 'VE';
      
      //console.log('🧪 Usando país override para desarrollo:', overrideCountryName, '(' + this.DEV_COUNTRY_OVERRIDE + ')');
      
      this._isVenezuela.next(isVE);
      this._countryName.next(overrideCountryName);
      this._countryCode.next(this.DEV_COUNTRY_OVERRIDE);
      this.contentCountryService.setResolvedCountry(this.DEV_COUNTRY_OVERRIDE);
      this.locationChecked = true;
      
      return of({
        isVenezuela: isVE,
        countryName: overrideCountryName,
        countryCode: this.DEV_COUNTRY_OVERRIDE
      });
    }
    
    if (this.locationChecked) {
      return of({
        isVenezuela: this._isVenezuela.getValue(),
        countryName: this._countryName.getValue(),
        countryCode: this._countryCode.getValue(),
      });
    }

    return this.getIpInfo()
      .pipe(
        timeout(8000), // Aumentar timeout a 8 segundos
        map(response => {
          //console.log('📡 Respuesta de API de geolocalización:', response);
          
          let isVE = true;
          let countryName = 'Venezuela';
          let countryCode = 'VE';
          
          if (response && response.country_code) {
            isVE = response.country_code === 'VE';
            countryName = response.country_name || 'Desconocido';
            countryCode = response.country_code;
            
            //console.log('✅ País detectado por API:', countryName, '(' + countryCode + ')');
            
            this._isVenezuela.next(isVE);
            this._countryName.next(countryName);
            this._countryCode.next(countryCode);
            this.locationChecked = true;

            if (response !== this.fallbackIpInfo) {
              this.contentCountryService.setResolvedCountry(countryCode);
            }
          }/* else {
            console.warn('⚠️ Respuesta de API inválida, usando Venezuela por defecto');
          }*/
          
          return { isVenezuela: isVE, countryName, countryCode };
        }),
        catchError(error => {
          console.error('❌ Error al obtener la ubicación:', error);
          const errorValues = { isVenezuela: true, countryName: 'Venezuela (error)', countryCode: 'VE' };
          this._isVenezuela.next(errorValues.isVenezuela);
          this._countryName.next(errorValues.countryName);
          this._countryCode.next(errorValues.countryCode);
          this.locationChecked = true;
          return of(errorValues);
        })
      );
  }

  getIpInfo(): Observable<IpInfo> {
    //console.log('🌍 Intentando detección de país con ipapi.co...');
    
    // Primero intentar con ipapi.co
    return this.http.get<IpInfo>('https://ipapi.co/json/').pipe(
      catchError(error => {
        //console.warn('⚠️ Error con ipapi.co:', error);
        //console.log('🔄 Intentando con ipinfo.io...');
        
        // Segundo intento con ipinfo.io (formato diferente)
        return this.http.get<any>('https://ipinfo.io/json').pipe(
          map((response: any) => {
            // Convertir formato de ipinfo.io al formato esperado
            return {
              country_code: response.country,
              country_name: this.getCountryNameFromCode(response.country),
              city: response.city,
              region: response.region
            } as IpInfo;
          }),
          catchError(error2 => {
            //console.warn('⚠️ Error con ipinfo.io:', error2);
            //console.log('🔄 Intentando con ip-api.com...');
            
            // Tercer intento con ip-api.com
            return this.http.get<any>('http://ip-api.com/json').pipe(
              map((response: any) => {
                return {
                  country_code: response.countryCode,
                  country_name: response.country,
                  city: response.city,
                  region: response.regionName
                } as IpInfo;
              }),
              catchError(error3 => {
                console.error('❌ Error con todos los servicios de geolocalización');
                return of(this.fallbackIpInfo);
              })
            );
          })
        );
      })
    );
  }
  
  private getCountryNameFromCode(code: string): string {
    const countries: Record<string, string> = {
      'VE': 'Venezuela',
      'PE': 'Perú', 
      'AR': 'Argentina',
      'CO': 'Colombia',
      'CL': 'Chile',
      'BR': 'Brasil',
      'EC': 'Ecuador',
      'US': 'Estados Unidos',
      'MX': 'México',
      'ES': 'España'
    };
    return countries[code] || code;
  }
} 