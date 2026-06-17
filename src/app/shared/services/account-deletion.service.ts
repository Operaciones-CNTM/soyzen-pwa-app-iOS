import {
  HttpClient,
  HttpErrorResponse,
  HttpResponse,
} from "@angular/common/http";
import { Injectable, inject } from "@angular/core";
import { Observable, catchError, of, switchMap, throwError } from "rxjs";
import { environment } from "../../../environments/environment";
import {
  AccountDeletionReason,
  DeleteAccountRequest,
  DeleteAccountResponse,
} from "../interfaces/account-deletion.interface";

@Injectable({
  providedIn: "root",
})
export class AccountDeletionService {
  private readonly http = inject(HttpClient);
  private readonly urlApi = environment.apiUrl;

  getReasons(): Observable<AccountDeletionReason[]> {
    return this.http.get<AccountDeletionReason[]>(
      `${this.urlApi}/account/deletion/reasons`,
    );
  }

  deleteAccount(
    payload: DeleteAccountRequest,
  ): Observable<HttpResponse<DeleteAccountResponse>> {
    return this.http
      .post<DeleteAccountResponse>(`${this.urlApi}/account/deletion`, payload, {
        observe: "response",
      })
      .pipe(
        catchError((error: unknown) =>
          this.recoverFromDeletionTransportError(error),
        ),
      );
  }

  private recoverFromDeletionTransportError(
    error: unknown,
  ): Observable<HttpResponse<DeleteAccountResponse>> {
    if (!this.isDeletionTransportError(error)) {
      return throwError(() => error);
    }

    return this.http
      .get<unknown>(`${this.urlApi}/auth/user`, { observe: "response" })
      .pipe(
        switchMap((userResponse) => {
          if (userResponse.status === 401) {
            return of(
              new HttpResponse<DeleteAccountResponse>({
                body: { deleted: true },
                status: 200,
                statusText: "OK",
              }),
            );
          }
          return throwError(() => error);
        }),
        catchError(() => throwError(() => error)),
      );
  }

  private isDeletionTransportError(error: unknown): boolean {
    if (error instanceof HttpErrorResponse) {
      return error.status === 0 || error.error instanceof ProgressEvent;
    }

    if (error instanceof Error) {
      return /content.?length|failed to fetch|network error|networkerror/i.test(
        error.message,
      );
    }

    return false;
  }
}
