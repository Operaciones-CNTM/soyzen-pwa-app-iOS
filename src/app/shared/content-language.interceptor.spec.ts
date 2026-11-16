import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../environments/environment';
import { contentLanguageInterceptor, toContentLanguageTag } from './content-language.interceptor';
import { WeglotLanguageService } from './services/weglot-language.service';

const HEADER = 'x-context-language';

describe('contentLanguageInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let explicitLanguage: string | null;
  let isEnabled: boolean;

  beforeEach(() => {
    explicitLanguage = null;
    isEnabled = true;

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([contentLanguageInterceptor])),
        provideHttpClientTesting(),
        {
          provide: WeglotLanguageService,
          useValue: {
            isEnabled: () => isEnabled,
            getExplicitLanguage: () => explicitLanguage,
          },
        },
      ],
    });

    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('sends the explicit choice before the content features are known', () => {
    // Tras cambiar de idioma la página recarga y pide el contenido antes de
    // que responda GET /content-features (isEnabled() aún es false).
    explicitLanguage = 'es';
    isEnabled = false;
    const url = `${environment.apiUrl}/posts/501`;

    http.get(url).subscribe();

    const req = httpMock.expectOne(url);
    expect(req.request.headers.get(HEADER)).toBe('es');
    req.flush({});
  });

  it('does not add the header without an explicit choice before the features are known', () => {
    isEnabled = false;
    const url = `${environment.apiUrl}/posts/501`;

    http.get(url).subscribe();

    const req = httpMock.expectOne(url);
    expect(req.request.headers.has(HEADER)).toBeFalse();
    req.flush({});
  });

  it('adds the header to SoyZen API requests when there is an explicit choice', () => {
    explicitLanguage = 'en';
    const url = `${environment.apiUrl}/posts/all`;

    http.get(url).subscribe();

    const req = httpMock.expectOne(url);
    expect(req.request.headers.get(HEADER)).toBe('en');
    req.flush({});
  });

  it('normalizes the language tag (lowercase primary, uppercase region)', () => {
    explicitLanguage = 'pt-br';
    const url = `${environment.apiUrl}/posts/1`;

    http.get(url).subscribe();

    const req = httpMock.expectOne(url);
    expect(req.request.headers.get(HEADER)).toBe('pt-BR');
    req.flush({});
  });

  it('does not add the header without an explicit choice', () => {
    const url = `${environment.apiUrl}/posts/all`;

    http.get(url).subscribe();

    const req = httpMock.expectOne(url);
    expect(req.request.headers.has(HEADER)).toBeFalse();
    req.flush({});
  });

  it('does not add the header to third-party requests', () => {
    explicitLanguage = 'en';
    const urls = [
      'https://cdn.weglot.com/projects-settings.json',
      'https://dev-media.soyzen.com/image.png',
      'https://api.stripe.com/v1/tokens',
      'https://ipapi.co/json/',
      'assets/i18n/en.json',
      `${environment.apiUrl}-other/posts`,
    ];

    urls.forEach((url) => http.get(url).subscribe());

    urls.forEach((url) => {
      const req = httpMock.expectOne(url);
      expect(req.request.headers.has(HEADER)).toBeFalse();
      req.flush({});
    });
  });

  it('does not add a country header', () => {
    explicitLanguage = 'en';
    const url = `${environment.apiUrl}/posts/all`;

    http.get(url).subscribe();

    const req = httpMock.expectOne(url);
    expect(req.request.headers.has('x-context-country')).toBeFalse();
    req.flush({});
  });
});

describe('toContentLanguageTag', () => {
  it('formats BCP-47 tags', () => {
    expect(toContentLanguageTag('EN')).toBe('en');
    expect(toContentLanguageTag('pt_br')).toBe('pt-BR');
    expect(toContentLanguageTag('es-419')).toBe('es-419');
    expect(toContentLanguageTag('zh-hant-tw')).toBe('zh-Hant-TW');
  });
});
