import { AfterViewInit, Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { Router } from '@angular/router';

@Component({
  selector: 'app-typeform',
  standalone: true,
  imports: [],
  templateUrl: './typeform.component.html',
  styleUrl: './typeform.component.scss',
  schemas:[CUSTOM_ELEMENTS_SCHEMA]
})
export default class TypeformComponent implements AfterViewInit  {
  formId: string = '';

  constructor(private router: Router) {
    // Determinar qué formulario mostrar según la ruta
    if (this.router.url.includes('test-lenguaje-amor')) {
      this.formId = '01JKE1CJ2K72GRBSVDKM1VPP44';
    } else if (this.router.url.includes('calendario-lunar')) {
      this.formId = '01JMWRGJHTMTGNAKFAR3WVC04X';
    } else {
      this.formId = '01JHQX1EX3P7E7W5QCCTYJ88GZ';
    }
  }

  ngAfterViewInit(): void {
    this.loadTypeform();
  }

  loadTypeform(){
    const script = document.createElement('script');
    script.src = 'https://embed.typeform.com/next/embed.js';
    script.async = true;
    document.body.appendChild(script);
  }
}
