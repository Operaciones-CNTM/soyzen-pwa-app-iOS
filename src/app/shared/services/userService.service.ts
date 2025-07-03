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

  // Nuevo método para actualizar usuario con imagen
  updateUserWithImage(id: number, userData: Partial<UserAuth>, imageFile?: File): Observable<UserAuth> {
    const formData = new FormData();
    
    // Agregar todos los campos de usuario al FormData
    Object.keys(userData).forEach(key => {
      const value = userData[key as keyof UserAuth];
      if (value !== undefined && value !== null) {
        formData.append(key, value.toString());
      }
    });

    // Agregar la imagen si existe
    if (imageFile) {
      formData.append('file', imageFile);
    }

    return this.http.patch<UserAuth>(`${this.urlApi}/users/${id}`, formData)
      .pipe(
        map(response => response),
        tap(response => console.log('Usuario actualizado con imagen:', response))
      );
  }
  
  getTryandBuy(): Observable<User>{
    return this.http.get<UserRequest>(`${this.urlApi}/config-global/try-and-buy`)
    .pipe(
      map(response => response),
      tap(console.log),
    )
  }

  verifySession(sessionId: string): Observable<any> {
    return this.http.get<any>(`${this.urlApi}/users/verify-session/${sessionId}`)
      .pipe(
        map(response => response),
        tap(response => console.log('Verificación de sesión:', response))
      );
  }
}
