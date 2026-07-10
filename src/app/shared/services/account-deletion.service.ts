import { HttpClient, HttpResponse } from "@angular/common/http";
import { Injectable, inject } from "@angular/core";
import { from, Observable } from "rxjs";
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
    const token = localStorage.getItem("token");
    const headers: Record<string, string> = {
      ["Content-Type"]: "application/json",
      ["Accept"]: "application/json",
    };
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    // Usa fetch en lugar de XHR para evitar interferencia de scripts
    // de terceros (p. ej. Adjust) que parchean XMLHttpRequest.
    return from(
      fetch(`${this.urlApi}/account/deletion`, {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
      }).then(async (response) => {
        const body = await this.parseDeleteAccountResponse(response);

        if (!response.ok) {
          throw new HttpResponse({
            body,
            status: response.status,
            statusText: response.statusText,
            url: response.url,
          });
        }

        return new HttpResponse({
          body: body ?? { deleted: true },
          status: response.status,
          statusText: response.statusText,
          url: response.url,
        });
      }),
    );
  }

  private async parseDeleteAccountResponse(
    response: Response,
  ): Promise<DeleteAccountResponse | null> {
    const contentType = response.headers.get("content-type") ?? "";
    if (!contentType.includes("application/json")) {
      return response.ok ? { deleted: true } : null;
    }

    try {
      return (await response.json()) as DeleteAccountResponse;
    } catch {
      return response.ok ? { deleted: true } : null;
    }
  }
}
