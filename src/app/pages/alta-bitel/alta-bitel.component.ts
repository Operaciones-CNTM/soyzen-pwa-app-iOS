import { Component } from '@angular/core';
import { AltaBitelComponent as AltaBitelCardComponent, AltaBitelItem } from '../../shared/components/alta-bitel/alta-bitel.component';
import { Router } from '@angular/router';

@Component({
  selector: 'app-alta-bitel-page',
  standalone: true,
  imports: [AltaBitelCardComponent],
  templateUrl: './alta-bitel.component.html',
  styleUrls: ['./alta-bitel.component.scss']
})
export class AltaBitelPageComponent {
  
  // Custom items for the alta-bitel card
  altaBitelItems: AltaBitelItem[] = [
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

  constructor(private router: Router) {}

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
