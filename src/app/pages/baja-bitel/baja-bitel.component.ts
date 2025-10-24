import { Component, OnInit, inject, signal } from '@angular/core';
import { AltaBitelComponent as AltaBitelCardComponent, AltaBitelItem } from '../../shared/components/alta-bitel/alta-bitel.component';
import { Router } from '@angular/router';
import { ConfigGlobalService } from '../../shared/services/config-global.service';
import { TypeConfigGlobal, SubscriptionConfigResponse } from '../../shared/interfaces/config-global.interface';
import HeaderComponent from '../home/header/header.component';
import { Roles } from '@shared/services/auth.service';
@Component({
  selector: 'app-baja-bitel-page',
  standalone: true,
  imports: [AltaBitelCardComponent,HeaderComponent],
  templateUrl: './baja-bitel.component.html',
  styleUrls: ['./baja-bitel.component.scss']
})
export class BajaBitelPageComponent implements OnInit {
  private configGlobalService = inject(ConfigGlobalService);
  private router = inject(Router);
  readonly role = signal<string | null>(localStorage.getItem("role"));
  
  // Signals para manejar los datos
  subscriptionConfig = signal<SubscriptionConfigResponse | null>(null);
  bajaBitelItems = signal<AltaBitelItem[]>([]);
  isLoading = signal<boolean>(false);

  ngOnInit(): void {
    this.loadSubscriptionConfig();
  }

  get isSubscriber(): boolean {
    return this.role() === Roles.SUBSCRIBE;
  }

  private loadSubscriptionConfig(): void {
    this.isLoading.set(true);
    this.configGlobalService.getSubscriptionSteps(TypeConfigGlobal.SubscriptionCancel)
      .subscribe({
        next: (config) => {
          this.subscriptionConfig.set(config);
          this.mapConfigToItems(config);
          this.isLoading.set(false);
        },
        error: (error) => {
          console.error('Error loading subscription config:', error);
          // En caso de error, usar items por defecto
          this.setDefaultItems();
          this.isLoading.set(false);
        }
      });
  }

  private mapConfigToItems(config: SubscriptionConfigResponse): void {
    const items: AltaBitelItem[] = config.texts
      .sort((a, b) => a.step_order - b.step_order)
      .map(text => ({
        id: text.step_order,
        text: text.text
      }));
    
    this.bajaBitelItems.set(items);
  }

  private setDefaultItems(): void {
    const defaultItems: AltaBitelItem[] = [
      {
        id: 1,
        text: 'Envía un mensaje de texto con la palabra "BAJA" al 1234'
      },
      {
        id: 2,
        text: 'Textos referenciales, no son los textos, textos referenciales, no son los textos.'
      },
      {
        id: 3,
        text: 'Textos referenciales, no son los textos, textos referenciales, no son los textos.'
      },
      {
        id: 4,
        text: 'Recibirás un segundo mensaje de contenido del servicio con acceso al portal'
      }
    ];
    this.bajaBitelItems.set(defaultItems);
  }

  // Handle when user clicks "Iniciar sesión" (not used in baja)
  onIniciarSesion() {
    // Navigate to login page
    this.router.navigate(['/auth/login']);
  }

  // Handle when user clicks "Cancelar"
  onCancelar() {
    // Navigate back to home or previous page
    this.router.navigate(['/home']);
  }
}
