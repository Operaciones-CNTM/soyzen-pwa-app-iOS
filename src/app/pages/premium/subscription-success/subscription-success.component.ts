import { Component, OnInit, AfterViewInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, ActivatedRoute } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { UserServiceService } from '../../../shared/services/userService.service';
import { lastValueFrom } from 'rxjs';
import { LocationService } from '@shared/services/location.service';
import { ClickTrackingService } from '@shared/services/click-tracking.service';
import { OperatorEnum } from '@shared/enums/operators.enums';
import { WeglotLanguageService } from '@shared/services/weglot-language.service';

@Component({
  selector: 'app-subscription-success',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    MatIconModule
  ],
  templateUrl: './subscription-success.component.html',
  styleUrls: ['./subscription-success.component.scss', './subscription-success-mobile.component.scss']
})
export default class SubscriptionSuccessComponent implements OnInit, AfterViewInit {
  
  private route = inject(ActivatedRoute);
  private userService = inject(UserServiceService);
  private locationService = inject(LocationService);
  private clickTrackingService = inject(ClickTrackingService);
  private weglotLanguageService = inject(WeglotLanguageService);
  private readonly subscriptionOperatorStorageKey = 'subscriptionSuccessOperator';

  isDigitel = false;
  hasActiveSession = false;

  ngOnInit() {
    this.route.queryParams.subscribe(params => {
      const token = localStorage.getItem('token');
      const role = localStorage.getItem('role')?.toLowerCase();
      this.hasActiveSession = !!token && role !== 'guest';
      const sessionId = params['session_id'];
      const operatorFromQuery = (params['operator'] as string | undefined)?.toLowerCase();
      const operatorFromStorage = !sessionId
        ? sessionStorage.getItem(this.subscriptionOperatorStorageKey)?.toLowerCase()
        : null;
      const operator = operatorFromQuery || operatorFromStorage || null;
      this.isDigitel = operator === OperatorEnum.DIGITEL;
      sessionStorage.removeItem(this.subscriptionOperatorStorageKey);
      if (sessionId) {
        this.verifySession(sessionId);
      }
    });
  }

  ngAfterViewInit(): void {
    this.weglotLanguageService.syncDynamicView();
  }

  private async verifySession(sessionId: string): Promise<void> {
    const country = await lastValueFrom(this.locationService.checkLocation());

    // Obtener el click_id solo si existe, sin valores por defecto
    const clickId = this.clickTrackingService.getClickIdIfExists();

    // El método verifySession acepta goads como parámetro opcional
    // Si clickId es null, no se enviará el parámetro goads
    this.userService.verifySession(sessionId, country.countryCode, clickId || undefined).subscribe({
      next: (response: any) => {
        // Actualizar el token en localStorage si viene en la respuesta
        if (response && response.token) {
          localStorage.setItem('token', response.token);
          this.hasActiveSession = true;
        }

        // LIMPIAR el click_id después del pago exitoso
        this.clickTrackingService.clearClickId();
      },
      error: (error: any) => {
        console.error('Error al verificar sesión:', error);

        // También limpiar en caso de error para evitar reutilización
        this.clickTrackingService.clearClickId();
      }
    });
  }
} 