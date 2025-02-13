import { AfterViewInit, Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';

@Component({
  selector: 'app-typeform',
  standalone: true,
  imports: [],
  templateUrl: './typeform.component.html',
  styleUrl: './typeform.component.scss',
  schemas:[CUSTOM_ELEMENTS_SCHEMA]
})
export default class TypeformComponent implements AfterViewInit  {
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
