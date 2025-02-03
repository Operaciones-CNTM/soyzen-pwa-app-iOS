import { AfterViewInit, Component, CUSTOM_ELEMENTS_SCHEMA, inject, Renderer2 } from '@angular/core';

@Component({
  selector: 'app-typeform',
  standalone: true,
  imports: [],
  templateUrl: './typeform.component.html',
  styleUrl: './typeform.component.scss',
  schemas:[CUSTOM_ELEMENTS_SCHEMA]
})
export default class TypeformComponent implements AfterViewInit  {
  private renderer = inject(Renderer2);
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
