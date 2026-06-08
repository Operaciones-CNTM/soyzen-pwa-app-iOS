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
    console.log('🎆 SubscriptionSuccessComponent iniciado');
    // Obtener el session_id de los query parameters
    this.route.queryParams.subscribe(params => {
      console.log('🏁 SubscriptionSuccessComponent: Parámetros recibidos en success:', params);
      this.hasActiveSession = !!localStorage.getItem('token');
      const sessionId = params['session_id'];
      const operatorFromQuery = (params['operator'] as string | undefined)?.toLowerCase();
      const operatorFromStorage = !sessionId
        ? sessionStorage.getItem(this.subscriptionOperatorStorageKey)?.toLowerCase()
        : null;
      const operator = operatorFromQuery || operatorFromStorage || null;
      this.isDigitel = operator === OperatorEnum.DIGITEL;
      sessionStorage.removeItem(this.subscriptionOperatorStorageKey);
      if (sessionId) {
        console.log('🏁 SubscriptionSuccessComponent: Session ID encontrado:', sessionId);
        this.verifySession(sessionId);
      } else {
        console.log('🏁 SubscriptionSuccessComponent: ❌ No se encontró session_id en los parámetros');
      }
    });
  }

  ngAfterViewInit(): void {
    this.weglotLanguageService.syncDynamicView();
  }

  private async verifySession(sessionId: string): Promise<void> {
    console.log('🔄 Iniciando verificación de sesión...');
    const country = await lastValueFrom(this.locationService.checkLocation());
    console.log('🌍 País detectado:', country.countryCode);
    
    // Obtener el click_id solo si existe, sin valores por defecto
    const clickId = this.clickTrackingService.getClickIdIfExists();
    
    if (clickId) {
      console.log('🎯 Enviando click_id capturado:', clickId);
    } else {
      console.log('ℹ️ No hay click_id disponible, enviando petición sin goads');
    }
    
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
        console.log('🧹 Click ID limpiado después del pago exitoso');
      },
      error: (error: any) => {
        console.error('Error al verificar sesión:', error);
        
        // También limpiar en caso de error para evitar reutilización
        this.clickTrackingService.clearClickId();
        console.log('🧹 Click ID limpiado después del error en el pago');
      }
    });
  }
} 