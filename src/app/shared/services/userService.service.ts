import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from '../../../environments/environment';
import { User, UserAuth, UserRequest } from '../interfaces/user-request.interface';
import { Observable, map, pipe, tap } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class UserServiceService {

  private http = inject(HttpClient);
  private urlApi = environment.apiUrl;


  getUsersById(  id: number): Observable<UserAuth>{
    return this.http.get<UserAuth>(`${this.urlApi}/users/${id}`)
  }

  updateUser(id: number, userData: Partial<UserAuth>): Observable<UserAuth> {
    return this.http.patch<UserAuth>(`${this.urlApi}/users/${id}`, userData)
      .pipe(
        map(response => response),
        tap(response => console.log('Usuario actualizado:', response))
      );
  }
  
  getTryandBuy(): Observable<User>{
    return this.http.get<UserRequest>(`${this.urlApi}/config-global/try-and-buy`)
    .pipe(
      map(response => response),
      tap(console.log),
    )
  }
}
