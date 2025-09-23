import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from '../../../environments/environment';
import { UserAuth } from '../interfaces/user-request.interface';
import { Observable, map } from 'rxjs';
import { StripePayment } from '../interfaces/user-request.interface';
@Injectable({
  providedIn: "root",
})
export class UserServiceService {
  private http = inject(HttpClient);
  private urlApi = environment.apiUrl;

  getUsersById(id: number): Observable<UserAuth> {
    return this.http.get<UserAuth>(`${this.urlApi}/users/${id}`);
  }

  getUserWithPayment(
    id: number
  ): Observable<{ user: UserAuth; stripePayment: StripePayment }> {
    return this.http.get<{
      user: UserAuth;
      stripePayment: StripePayment;
    }>(`${this.urlApi}/users/${id}/profile-with-payment`);
  }

  updateUser(id: number, userData: Partial<UserAuth>): Observable<UserAuth> {
    return this.http
      .patch<UserAuth>(`${this.urlApi}/users/${id}`, userData)
      .pipe(map((response) => response));
  }

  // Nuevo método para actualizar usuario con imagen
  updateUserWithImage(
    id: number,
    userData: Partial<UserAuth>,
    imageFile?: File
  ): Observable<UserAuth> {
    const formData = new FormData();

    // Agregar todos los campos de usuario al FormData
    Object.keys(userData).forEach((key) => {
      const value = userData[key as keyof UserAuth];
      if (value !== undefined && value !== null) {
        formData.append(key, value.toString());
      }
    });

    // Agregar la imagen si existe
    if (imageFile) {
      formData.append("file", imageFile);
    }

    return this.http
      .patch<UserAuth>(`${this.urlApi}/users/${id}`, formData)
      .pipe(map((response) => response));
  }

  verifySession(sessionId: string, countryCode: string, goads?:string): Observable<any> {
    let params = new HttpParams();
    params=params.append('country', countryCode);
    if (goads) {
      params=params.append('goads', goads);
    }
    return this.http.get<any>(`${this.urlApi}/users/verify-session/${sessionId}`, {params})
      .pipe(
        map(response => response),
      );
  }
}
