import { CommonModule } from '@angular/common';
import { Component, Input, Output, EventEmitter, ViewEncapsulation } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

export interface AltaBitelItem {
  id: number;
  text: string;
}

@Component({
  selector: 'app-alta-bitel',
  standalone: true,
  imports: [
    CommonModule,
    MatIconModule
  ],
  templateUrl: './alta-bitel.component.html',
  styleUrls: ['./alta-bitel.component.scss'],
  encapsulation: ViewEncapsulation.None
})
export class AltaBitelComponent {
  @Input() type: 'alta' | 'baja' = 'alta';
  @Input() items: AltaBitelItem[] = [];
  @Input() isLoading: boolean = false;
  @Input() contentTitle: any = ''; 
  @Input() contentSubtitle: any = '';
  @Output() iniciarSesionClick = new EventEmitter<void>();
  @Output() porAhoraNoClick = new EventEmitter<void>();

  get defaultItems(): AltaBitelItem[] {
    if (this.type === 'baja') {
      return [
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
    }
    return [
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
  }

  get displayItems(): AltaBitelItem[] {
    return this.items.length > 0 ? this.items : this.defaultItems;
  }

  get mainTitle(): string {
    console.log('contentTitle ss', this.contentTitle);
    return this.contentTitle
  }

  get subtitle(): string {
    console.log('contentSubtitle ss', this.contentSubtitle);
    return this.contentSubtitle
  }

  get buttonText(): string {
    return this.type === 'baja' ? 'Cancelar' : 'Iniciar sesión';
  }

  get bottomText(): string {
    return this.type === 'baja'
      ? '¡Te vamos a extrañar, pero aquí te esperamos cuando quieras volver!'
      : 'Por ahora no';
  }

  onIniciarSesion() {
    this.iniciarSesionClick.emit();
  }

  onPorAhoraNo() {
    this.porAhoraNoClick.emit();
  }

  sanitizeTitle(content: string): string {
    if (!content) return '';
  
    // Buscar la palabra "emocionados" (case-insensitive) y envolverla en un span
    return content.replace(/(emocionados)/gi, '<span class="highlight-word">$1</span>');
  }
}
