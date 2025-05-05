import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class LocationService {
  // Variable fija para activar/desactivar la geolocalización en toda la aplicación
  // CAMBIAR ESTE VALOR A false PARA DESACTIVAR LA GEOLOCALIZACIÓN
  private readonly GEOLOCATION_ENABLED = false;
  
  // No usamos BehaviorSubject porque queremos un valor fijo
  private _isVenezuela = new BehaviorSubject<boolean>(true); // Por defecto true si está desactivada
  public isVenezuela$ = this._isVenezuela.asObservable();
  
  private _countryName = new BehaviorSubject<string>('Geolocalización desactivada');
  public countryName$ = this._countryName.asObservable();
  
  constructor(private http: HttpClient) {
    // Si la geolocalización está activada, obtenemos la ubicación real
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

  private checkLocation(): void {
    this.getIpInfo().subscribe({
      next: (response) => {
        const isVE = response.country_code === 'VE';
        this._isVenezuela.next(isVE);
        this._countryName.next(response.country_name);
      },
      error: () => {
        this._isVenezuela.next(false);
        this._countryName.next('No detectado');
      }
    });
  }

  getIpInfo(): Observable<any> {
    return this.http.get('https://ipapi.co/json/');
  }
} 