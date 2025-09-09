import { Component } from '@angular/core';
import { AltaBitelComponent as AltaBitelCardComponent, AltaBitelItem } from '../../shared/components/alta-bitel/alta-bitel.component';
import { Router } from '@angular/router';

@Component({
  selector: 'app-baja-bitel-page',
  standalone: true,
  imports: [AltaBitelCardComponent],
  templateUrl: './baja-bitel.component.html',
  styleUrls: ['./baja-bitel.component.scss']
})
export class BajaBitelPageComponent {
  
  // Custom items for the baja-bitel card
  bajaBitelItems: AltaBitelItem[] = [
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

  constructor(private router: Router) {}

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
