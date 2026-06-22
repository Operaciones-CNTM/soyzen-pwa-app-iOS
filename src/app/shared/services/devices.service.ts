import { HttpClient } from "@angular/common/http";
import { Injectable, inject } from "@angular/core";
import { Observable } from "rxjs";
import { environment } from "../../../environments/environment";

export type DevicePlatform = "web" | "android" | "ios";

export interface RegisterDevicePayload {
  token: string;
  platform: DevicePlatform;
}

export interface DeviceResponse {
  success: boolean;
  statusCode: number;
  message: string;
}

@Injectable({
  providedIn: "root",
})
export class DevicesService {
  private readonly http = inject(HttpClient);
  private readonly urlApi = environment.apiUrl;

  get apiUrlForDebug(): string {
    return this.urlApi;
  }

  register(payload: RegisterDevicePayload): Observable<DeviceResponse> {
    return this.http.post<DeviceResponse>(
      `${this.urlApi}/devices/register`,
      payload,
    );
  }

  unregister(token: string): Observable<DeviceResponse> {
    return this.http.delete<DeviceResponse>(
      `${this.urlApi}/devices/${encodeURIComponent(token)}`,
    );
  }
}
