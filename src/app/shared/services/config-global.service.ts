import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ConfigGlobalDto, TypeConfigGlobal } from '../interfaces/config-global.interface';

@Injectable({
  providedIn: 'root'
})
export class ConfigGlobalService {
  private api = 'config-global';

  constructor(private http: HttpClient) {}

  getByType(type: TypeConfigGlobal): Observable<ConfigGlobalDto> {
    return this.http.get<ConfigGlobalDto>(`${environment.apiUrl}/${this.api}/type/${type}`);
  }
}
