import { CommonModule } from '@angular/common';
import { NO_ERRORS_SCHEMA, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { EMPTY } from 'rxjs';
import HeaderComponent from './header.component';
import { ExplorarService } from '../../explorar/services/explorar.service';
import { RoleService } from '../../../services/role.service';
import { WeglotLanguageService } from '@shared/services/weglot-language.service';
import { UtilsService } from '@shared/utils/utils.service';

describe('HeaderComponent Explorar title', () => {
  const pageTitle = signal('Explorar');

  beforeEach(async () => {
    pageTitle.set('Explorar');
    TestBed.configureTestingModule({
      imports: [HeaderComponent],
      providers: [
        { provide: Router, useValue: { events: EMPTY, url: '/explorar' } },
        { provide: UtilsService, useValue: { detectDevice: () => [false, false] } },
        { provide: WeglotLanguageService, useValue: { init: () => undefined } },
        { provide: RoleService, useValue: { roleSignal: signal('guest') } },
        { provide: ExplorarService, useValue: { pageTitle, isExplorarChromeUrl: () => true } },
      ],
    }).overrideComponent(HeaderComponent, {
      set: { imports: [CommonModule], schemas: [NO_ERRORS_SCHEMA] },
    });
    await TestBed.compileComponents();
  });

  const renderTitle = () => {
    const fixture = TestBed.createComponent(HeaderComponent);
    fixture.detectChanges();
    const title = () => fixture.nativeElement.querySelector('.header-explorar-title') as HTMLElement;
    return { fixture, title };
  };

  it('leaves the title translatable by Weglot', () => {
    const { title } = renderTitle();

    expect(title().textContent?.trim()).toBe('Explorar');
    expect(title().hasAttribute('data-wg-notranslate')).toBeFalse();
    expect(title().classList.contains('notranslate')).toBeFalse();
  });

  // Weglot reemplaza el texto del nodo al traducir: si Angular solo cambiara
  // ese texto, quedaría el título anterior traducido. Un elemento nuevo por
  // título hace que Weglot lo vea y lo traduzca.
  it('renders a new element when the title changes', () => {
    const { fixture, title } = renderTitle();
    const first = title();

    pageTitle.set('Meditación');
    fixture.detectChanges();

    expect(title()).not.toBe(first);
    expect(title().textContent?.trim()).toBe('Meditación');
  });
});
