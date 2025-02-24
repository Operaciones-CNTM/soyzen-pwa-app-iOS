import { Injectable } from '@angular/core';
import { Meta } from '@angular/platform-browser';

@Injectable({
  providedIn: 'root'
})
export class MetaService {
  constructor(private meta: Meta) {}

  setShareMetaTags(data: { 
    quote: string, 
    image: string, 
    url: string 
  }) {
    // Limpiar meta tags anteriores
    this.meta.removeTag('property="og:title"');
    this.meta.removeTag('property="og:description"');
    this.meta.removeTag('property="og:image"');
    this.meta.removeTag('property="og:url"');

    // Agregar nuevos meta tags
    this.meta.addTags([
      { property: 'og:title', content: 'SoyZen - Motivación Diaria' },
      { property: 'og:description', content: data.quote },
      { property: 'og:image', content: data.image },
      { property: 'og:url', content: data.url }
    ]);
  }

  clearShareMetaTags() {
    this.meta.removeTag('property="og:title"');
    this.meta.removeTag('property="og:description"');
    this.meta.removeTag('property="og:image"');
    this.meta.removeTag('property="og:url"');
  }
} 