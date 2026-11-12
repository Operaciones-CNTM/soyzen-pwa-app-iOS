import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../environments/environment';
import { contentCountryInterceptor } from './content-country.interceptor';
import { LocationService } from './services/location.service';

const HEADER = 'x-context-country';
const IPAPI_URL = 'https://ipapi.co/json/';
const IPINFO_URL = 'https://ipinfo.io/json';
const IP_API_URL = 'http://ip-api.com/json';
const API_URL = `${environment.apiUrl}/posts/all`;

describe('contentCountryInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([contentCountryInterceptor])),
        provideHttpClientTesting(),
      ],
    });

    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
    // El constructor de LocationService lanza la detección por IP una sola vez.
    TestBed.inject(LocationService);
  });

  afterEach(() => httpMock.verify());

  const failLookup = (url: string) =>
    httpMock.expectOne(url).flush(null, { status: 500, statusText: 'Server Error' });

  it('does not add the header to the IP lookup itself', () => {
    const lookup = httpMock.expectOne(IPAPI_URL);

    expect(lookup.request.headers.has(HEADER)).toBeFalse();
    lookup.flush({ country_code: 'PE', country_name: 'Peru' });
  });

  it('does not add the header before the country is resolved', () => {
    const lookup = httpMock.expectOne(IPAPI_URL);

    http.get(API_URL).subscribe();

    const req = httpMock.expectOne(API_URL);
    expect(req.request.headers.has(HEADER)).toBeFalse();
    req.flush({});
    lookup.flush({ country_code: 'PE', country_name: 'Peru' });
  });

  it('adds the resolved country to SoyZen API requests without new lookups', () => {
    httpMock.expectOne(IPAPI_URL).flush({ country_code: 'pe', country_name: 'Peru' });

    [1, 2, 3].forEach(() => http.get(API_URL).subscribe());

    const requests = httpMock.match(API_URL);
    expect(requests.length).toBe(3);
    requests.forEach((req) => {
      expect(req.request.headers.get(HEADER)).toBe('PE');
      req.flush({});
    });
    httpMock.expectNone(IPAPI_URL);
    httpMock.expectNone(IPINFO_URL);
    httpMock.expectNone(IP_API_URL);
  });

  it('does not add the header to third-party requests', () => {
    httpMock.expectOne(IPAPI_URL).flush({ country_code: 'PE', country_name: 'Peru' });
    const urls = [
      'https://cdn.weglot.com/projects-settings.json',
      'https://dev-media.soyzen.com/image.png',
      'https://api.stripe.com/v1/tokens',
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

  it('does not send the VE fallback when every lookup fails', () => {
    failLookup(IPAPI_URL);
    failLookup(IPINFO_URL);
    httpMock.expectNone(IP_API_URL);

    http.get(API_URL).subscribe();

    const req = httpMock.expectOne(API_URL);
    expect(req.request.headers.has(HEADER)).toBeFalse();
    req.flush({});
  });

  it('uses the country from a secondary lookup service', () => {
    failLookup(IPAPI_URL);
    httpMock.expectOne(IPINFO_URL).flush({ country: 'CO' });

    http.get(API_URL).subscribe();

    const req = httpMock.expectOne(API_URL);
    expect(req.request.headers.get(HEADER)).toBe('CO');
    req.flush({});
  });
});
