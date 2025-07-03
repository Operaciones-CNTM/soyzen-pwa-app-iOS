import { Injectable, inject } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { UserServiceService } from './userService.service';

@Injectable({
  providedIn: 'root'
})
export class TryAndBuyService {
  private tryAndBuySubject = new BehaviorSubject<any>(null);
  public tryAndBuy$ = this.tryAndBuySubject.asObservable();
  private isLoading = false;
  private servicioAuth = inject(UserServiceService);

  constructor() { }

  // Método para cargar la configuración del try-and-buy
  loadTryAndBuyConfig(): void {
    if (this.isLoading) return; // Evitar múltiples llamadas simultáneas
    
    this.isLoading = true;
    this.servicioAuth.getTryandBuy().subscribe({
      next: (response) => {
        // Si el try-and-buy está inactivo, eliminamos la entrada del localStorage
        // en lugar de almacenar un valor falso
        const jsonResponse = JSON.parse(JSON.stringify(response));
        if (jsonResponse.active) {
          localStorage.setItem('tryandbuy', 'true');
        } else {
          localStorage.removeItem('tryandbuy');
        }
        this.tryAndBuySubject.next(response); // Actualiza el BehaviorSubject
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Error en try-and-buy:', err);
        this.isLoading = false;
      },
    });
  }

  // Método para obtener el estado actual
  getCurrentState(): any {
    return this.tryAndBuySubject.value;
  }

  // Método para actualizar el estado manualmente si es necesario
  updateState(state: any): void {
    this.tryAndBuySubject.next(state);
  }
} 