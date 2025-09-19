import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, ActivatedRoute } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { UserServiceService } from '../../../shared/services/userService.service';
import { lastValueFrom } from 'rxjs';
import { LocationService } from '@shared/services/location.service';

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
export default class SubscriptionSuccessComponent implements OnInit {
  
  private route = inject(ActivatedRoute);
  private userService = inject(UserServiceService);
  private locationService = inject(LocationService);

  ngOnInit() {
    // Obtener el session_id de los query parameters
    this.route.queryParams.subscribe(params => {
      const sessionId = params['session_id'];
      if (sessionId) {
        this.verifySession(sessionId);
      }
    });
  }

  private async verifySession(sessionId: string): Promise<void> {
    const country = await lastValueFrom(this.locationService.checkLocation());
    const goads = 'GOA1';
    this.userService.verifySession(sessionId, country.countryCode, goads).subscribe({
      next: (response: any) => {
        // Actualizar el token en localStorage si viene en la respuesta
        if (response && response.token) {
          localStorage.setItem('token', response.token);
        }
      },
      error: (error: any) => {
        console.error('Error al verificar sesión:', error);
      }
    });
  }
} 