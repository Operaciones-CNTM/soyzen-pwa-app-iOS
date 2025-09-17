import { Injectable, signal } from "@angular/core";
import { HttpClient } from "@angular/common/http";
import { Observable } from "rxjs";
import { environment } from "../../../environments/environment";
import {
  ConfigGlobalDto,
  TypeConfigGlobal,
  SubscriptionConfigResponse,
} from "../interfaces/config-global.interface";
import { LocationService } from "./location.service";

@Injectable({
  providedIn: "root",
})
export class ConfigGlobalService {
  private api = 'config-global';
  private countryCode = signal<string>('VE');

  constructor(
    private readonly http: HttpClient,
    private readonly locationService: LocationService
  ) {
    this.locationService.countryCode$.subscribe((code) => {
      this.countryCode.set(code || 'VE');
    });
  }

  getByType(type: TypeConfigGlobal): Observable<ConfigGlobalDto> {
    return this.http.get<ConfigGlobalDto>(
      `${environment.apiUrl}/${
        this.api
      }/type/${type}/country/${this.countryCode()}`
    );
  }

  getSubscriptionConfig(type: TypeConfigGlobal): Observable<SubscriptionConfigResponse> {
    return this.http.get<SubscriptionConfigResponse>(
      `${environment.apiUrl}/${
        this.api
      }/type/${type}/country/${this.countryCode()}`
    );
  }

  getSubscriptionSteps(type: TypeConfigGlobal): Observable<SubscriptionConfigResponse> {
    return this.http.get<SubscriptionConfigResponse>(
      `${environment.apiUrl}/${
        this.api
      }/subscription/${type}/country/${this.countryCode()}`
    );
  }
}
