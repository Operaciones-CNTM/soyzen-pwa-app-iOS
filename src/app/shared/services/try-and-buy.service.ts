import { Injectable, inject } from "@angular/core";
import { BehaviorSubject, catchError, Observable, of, tap } from "rxjs";
import { ConfigGlobalService } from "./config-global.service";
import {
  ConfigGlobalDto,
  TypeConfigGlobal,
} from "@shared/interfaces/config-global.interface";

type TryAndBuyType = ConfigGlobalDto | null;

@Injectable({
  providedIn: "root",
})
export class TryAndBuyService {
  private tryAndBuySubject = new BehaviorSubject<TryAndBuyType>(null);
  public tryAndBuy$ = this.tryAndBuySubject.asObservable();
  private isLoading = false;
  private configGlobalService = inject(ConfigGlobalService);

  // Método para cargar la configuración del try-and-buy
  loadTryAndBuyConfig(): void {
    if (this.isLoading) return;

    this.isLoading = true;
    this.configGlobalService.getByType(TypeConfigGlobal.TryAndBuy).subscribe({
      next: (response: ConfigGlobalDto) => {
        this.setResponse(response);
        this.isLoading = false;
      },
      error: (err) => {
        console.error("Error en try-and-buy:", err);
        this.isLoading = false;
      },
    });
  }

  getCurrentOrgetTryAndBuyConfig(): Observable<TryAndBuyType> {
    if (this.getCurrentState()) {
      return this.tryAndBuy$;
    }

    return this.getTryAndBuyConfig();
  }

  getTryAndBuyConfig(): Observable<TryAndBuyType> {
    return this.configGlobalService.getByType(TypeConfigGlobal.TryAndBuy).pipe(
      tap((response: ConfigGlobalDto) => this.setResponse(response)),
      catchError((err) => {
        console.error("Error en try-and-buy:", err);
        return of(null);
      })
    );
  }

  // Método para obtener el estado actual
  getCurrentState(): TryAndBuyType {
    return this.tryAndBuySubject.value;
  }

  // Método para actualizar el estado manualmente si es necesario
  updateState(state: TryAndBuyType): void {
    this.tryAndBuySubject.next(state);
  }

  private setResponse(response: ConfigGlobalDto): void {
    const jsonResponse = JSON.parse(JSON.stringify(response));
    if (jsonResponse.active) {
      localStorage.setItem("tryandbuy", "true");
    } else {
      localStorage.removeItem("tryandbuy");
    }
    this.tryAndBuySubject.next(response);
  }
}
