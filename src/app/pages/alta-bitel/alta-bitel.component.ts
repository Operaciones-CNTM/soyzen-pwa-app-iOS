import { Component, OnInit, inject, signal } from '@angular/core';
import { AltaBitelComponent as AltaBitelCardComponent, AltaBitelItem } from '../../shared/components/alta-bitel/alta-bitel.component';
import { Router } from '@angular/router';
import { ConfigGlobalService } from '../../shared/services/config-global.service';
import { TypeConfigGlobal, SubscriptionConfigResponse } from '../../shared/interfaces/config-global.interface';

@Component({
  selector: 'app-alta-bitel-page',
  standalone: true,
  imports: [AltaBitelCardComponent],
  templateUrl: './alta-bitel.component.html',
  styleUrls: ['./alta-bitel.component.scss']
})
export class AltaBitelPageComponent implements OnInit {
  private configGlobalService = inject(ConfigGlobalService);
  private router = inject(Router);
  
  // Signals para manejar los datos
  subscriptionConfig = signal<SubscriptionConfigResponse | null>(null);
  altaBitelItems = signal<AltaBitelItem[]>([]);
  isLoading = signal<boolean>(false);
  
  ngOnInit(): void {
    this.loadSubscriptionConfig();
  }

  private loadSubscriptionConfig(): void {
    this.isLoading.set(true);
    this.configGlobalService.getSubscriptionSteps(TypeConfigGlobal.SubscriptionSignup)
      .subscribe({
        next: (config) => {
          console.log('config', config);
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
    
    this.altaBitelItems.set(items);
  }

  private setDefaultItems(): void {
    const defaultItems: AltaBitelItem[] = [
      {
        id: 1,
        text: 'Envía un mensaje de texto con la palabra "ALTA" al 1234'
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
        text: 'Textos referenciales, no son los textos, textos referenciales, no son los textos.'
      }
    ];
    this.altaBitelItems.set(defaultItems);
  }

  // Handle when user clicks "Iniciar sesión"
  onIniciarSesion() {
    // Navigate to login page
    this.router.navigate(['/auth/login']);
  }

  // Handle when user clicks "Por ahora no"
  onPorAhoraNo() {
    // Navigate back to home or previous page
    this.router.navigate(['/home']);
  }
}
