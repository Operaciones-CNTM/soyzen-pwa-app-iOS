import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, ActivatedRoute } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { UserServiceService } from '../../../shared/services/userService.service';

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

  ngOnInit() {
    // Obtener el session_id de los query parameters
    this.route.queryParams.subscribe(params => {
      const sessionId = params['session_id'];
      if (sessionId) {
        console.log('Session ID obtenido:', sessionId);
        this.verifySession(sessionId);
      }
    });
  }

  private verifySession(sessionId: string): void {
    this.userService.verifySession(sessionId).subscribe({
      next: (response: any) => {
        console.log('Respuesta del verify-session:', response);
        
        // Actualizar el token en localStorage si viene en la respuesta
        if (response && response.token) {
          localStorage.setItem('token', response.token);
          console.log('Token actualizado en localStorage:', response.token);
        }
      },
      error: (error: any) => {
        console.error('Error al verificar sesión:', error);
      }
    });
  }
} 