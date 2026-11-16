import { TestBed, fakeAsync, flush, flushMicrotasks, tick } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { environment } from '../../../environments/environment';
import { UserLanguageSyncService } from './user-language-sync.service';
import { WeglotLanguageService } from './weglot-language.service';

describe('UserLanguageSyncService', () => {
  let service: UserLanguageSyncService;
  let http: HttpTestingController;
  let pageLanguage: string | null;
  let switchLanguage: jasmine.Spy;
  const isEnabled = signal(true);
  const languageUrl = (id: number) => `${environment.apiUrl}/users/${id}/language`;

  beforeEach(() => {
    pageLanguage = 'es';
    isEnabled.set(true);
    localStorage.setItem('token', 'jwt');
    localStorage.setItem('userId', '7');
    switchLanguage = jasmine.createSpy('switchLanguage').and.returnValue(Promise.resolve());

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: WeglotLanguageService,
          useValue: {
            isEnabled,
            languageResolved: Promise.resolve(),
            currentLanguage: signal('es'),
            getTargetLanguage: () => pageLanguage,
            switchLanguage,
          },
        },
      ],
    });
    service = TestBed.inject(UserLanguageSyncService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    localStorage.removeItem('token');
    localStorage.removeItem('userId');
  });

  describe('syncFromUser', () => {
    it('applies the account language when it differs from the page', fakeAsync(() => {
      service.syncFromUser({ id: 7, preferredLanguage: 'en' });
      flushMicrotasks();

      expect(switchLanguage).toHaveBeenCalledOnceWith('en');
      http.expectNone(languageUrl(7));
    }));

    it('does nothing when the account language is already the page language', fakeAsync(() => {
      pageLanguage = 'en';
      service.syncFromUser({ id: 7, preferredLanguage: 'en-US' });
      flushMicrotasks();

      expect(switchLanguage).not.toHaveBeenCalled();
      http.expectNone(languageUrl(7));
    }));

    it('ignores account languages the product does not offer', fakeAsync(() => {
      service.syncFromUser({ id: 7, preferredLanguage: 'ro' });
      flushMicrotasks();

      expect(switchLanguage).not.toHaveBeenCalled();
    }));

    it('saves the page language when the account has none', fakeAsync(() => {
      pageLanguage = 'en';
      service.syncFromUser({ id: 7, preferredLanguage: null });
      flushMicrotasks();

      const request = http.expectOne(languageUrl(7));
      expect(request.request.method).toBe('PATCH');
      expect(request.request.body).toEqual({ language: 'en' });
      request.flush({ preferredLanguage: 'en' });
      expect(switchLanguage).not.toHaveBeenCalled();
    }));

    it('ignores save errors', fakeAsync(() => {
      spyOn(console, 'warn');
      service.syncFromUser({ id: 7, preferredLanguage: null });
      flushMicrotasks();

      http.expectOne(languageUrl(7)).flush(null, { status: 500, statusText: 'Error' });
      flushMicrotasks();
      expect(console.warn).toHaveBeenCalled();
    }));

    it('does not repeat the same sync on every user refresh', fakeAsync(() => {
      service.syncFromUser({ id: 7, preferredLanguage: null });
      flushMicrotasks();
      http.expectOne(languageUrl(7)).flush({ preferredLanguage: 'es' });

      service.syncFromUser({ id: 7, preferredLanguage: null });
      flushMicrotasks();
      http.expectNone(languageUrl(7));
      expect(switchLanguage).not.toHaveBeenCalled();
    }));

    it('applies the language of a different user who logs in on the device', fakeAsync(() => {
      pageLanguage = 'en';
      service.syncFromUser({ id: 7, preferredLanguage: 'en' });
      flushMicrotasks();
      expect(switchLanguage).not.toHaveBeenCalled();

      localStorage.setItem('userId', '8');
      service.syncFromUser({ id: 8, preferredLanguage: 'es' });
      flushMicrotasks();
      expect(switchLanguage).toHaveBeenCalledOnceWith('es');
    }));

    it('applies the account language on every new login, even a combination already handled', fakeAsync(() => {
      // S (7, en) inicia sesión con la página en español: cambia a inglés.
      localStorage.setItem('token', 'jwt-s1');
      service.syncFromUser({ id: 7, preferredLanguage: 'en' });
      flushMicrotasks();
      expect(switchLanguage).toHaveBeenCalledOnceWith('en');

      // Si el cambio no llegó a recargar, cerrar sesión no recarga: la página
      // sigue en español y la misma combinación vuelve con un nuevo login.
      localStorage.removeItem('token');
      localStorage.setItem('token', 'jwt-s2');
      service.syncFromUser({ id: 7, preferredLanguage: 'en' });
      flushMicrotasks();
      expect(switchLanguage).toHaveBeenCalledTimes(2);
      expect(switchLanguage.calls.mostRecent().args).toEqual(['en']);
    }));

    it('applies the account language after another user logs out on the same page', fakeAsync(() => {
      localStorage.setItem('userId', '8');
      localStorage.setItem('token', 'jwt-r');
      service.syncFromUser({ id: 8, preferredLanguage: 'es' });
      flushMicrotasks();
      expect(switchLanguage).not.toHaveBeenCalled();

      localStorage.setItem('userId', '7');
      localStorage.setItem('token', 'jwt-s');
      service.syncFromUser({ id: 7, preferredLanguage: 'en' });
      flushMicrotasks();
      expect(switchLanguage).toHaveBeenCalledOnceWith('en');
    }));

    it('waits for the content features when they are not known yet at login', fakeAsync(() => {
      let resolveLanguage!: () => void;
      const languageService = TestBed.inject(WeglotLanguageService) as unknown as {
        languageResolved: Promise<void>;
      };
      languageService.languageResolved = new Promise<void>((resolve) => (resolveLanguage = resolve));
      isEnabled.set(false);

      service.syncFromUser({ id: 7, preferredLanguage: 'en' });
      flushMicrotasks();
      expect(switchLanguage).not.toHaveBeenCalled();

      isEnabled.set(true);
      resolveLanguage();
      flushMicrotasks();
      expect(switchLanguage).toHaveBeenCalledOnceWith('en');
    }));

    it('skips payloads without the field, a stale user or a closed session', fakeAsync(() => {
      service.syncFromUser({ id: 7 });
      service.syncFromUser({ id: 9, preferredLanguage: 'en' });
      localStorage.removeItem('token');
      service.syncFromUser({ id: 7, preferredLanguage: 'en' });
      flushMicrotasks();

      expect(switchLanguage).not.toHaveBeenCalled();
      http.expectNone(languageUrl(7));
    }));

    it('does nothing while localization is off', fakeAsync(() => {
      isEnabled.set(false);
      service.syncFromUser({ id: 7, preferredLanguage: 'en' });
      flushMicrotasks();

      expect(switchLanguage).not.toHaveBeenCalled();
    }));
  });

  describe('selectLanguage', () => {
    it('sends the choice to the account before switching (which reloads)', fakeAsync(() => {
      void service.selectLanguage('en');
      flushMicrotasks();

      const request = http.expectOne(languageUrl(7));
      expect(request.request.method).toBe('PATCH');
      expect(request.request.body).toEqual({ language: 'en' });
      expect(switchLanguage).not.toHaveBeenCalled();

      request.flush({ preferredLanguage: 'en' });
      flushMicrotasks();
      expect(switchLanguage).toHaveBeenCalledOnceWith('en');
      flush();
    }));

    it('switches anyway when saving is slow', fakeAsync(() => {
      void service.selectLanguage('en');
      flushMicrotasks();
      const request = http.expectOne(languageUrl(7));

      tick(service.SAVE_BEFORE_SWITCH_TIMEOUT_MS);
      flushMicrotasks();
      expect(switchLanguage).toHaveBeenCalledOnceWith('en');
      request.flush({ preferredLanguage: 'en' });
    }));

    it('switches anyway when saving fails', fakeAsync(() => {
      spyOn(console, 'warn');
      void service.selectLanguage('en');
      flushMicrotasks();

      http.expectOne(languageUrl(7)).flush(null, { status: 500, statusText: 'Error' });
      flushMicrotasks();
      expect(switchLanguage).toHaveBeenCalledOnceWith('en');
      flush();
    }));

    it('only switches for guests', fakeAsync(() => {
      localStorage.removeItem('token');
      void service.selectLanguage('en');
      flushMicrotasks();

      http.expectNone(languageUrl(7));
      expect(switchLanguage).toHaveBeenCalledOnceWith('en');
    }));
  });
});
