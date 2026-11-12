import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { ContentFeaturesLoaderService } from './content-features-loader.service';
import { ContentFeaturesService } from './content-features.service';

describe('ContentFeaturesLoaderService', () => {
  let loader: ContentFeaturesLoaderService;
  let features: ContentFeaturesService;
  let httpMock: HttpTestingController;
  const url = `${environment.apiUrl}/content-features`;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    loader = TestBed.inject(ContentFeaturesLoaderService);
    features = TestBed.inject(ContentFeaturesService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('starts off before the API answers', () => {
    expect(features.localizationEnabled()).toBeFalse();
  });

  it('turns localization on when the API says so', () => {
    let actual: boolean | undefined;
    loader.load().subscribe((enabled) => (actual = enabled));

    httpMock.expectOne(url).flush({ localization: true });

    expect(actual).toBeTrue();
    expect(features.localizationEnabled()).toBeTrue();
  });

  it('keeps it off when the API says off', () => {
    loader.load().subscribe();

    httpMock.expectOne(url).flush({ localization: false });

    expect(features.localizationEnabled()).toBeFalse();
  });

  it('keeps it off when the API fails (old API or no network)', () => {
    let actual: boolean | undefined;
    loader.load().subscribe((enabled) => (actual = enabled));

    httpMock.expectOne(url).flush('Not found', { status: 404, statusText: 'Not Found' });

    expect(actual).toBeFalse();
    expect(features.localizationEnabled()).toBeFalse();
  });

  it('only accepts a real boolean true', () => {
    loader.load().subscribe();

    httpMock.expectOne(url).flush({ localization: 'true' });

    expect(features.localizationEnabled()).toBeFalse();
  });

  describe('suggested language', () => {
    it('starts as null before the API answers', () => {
      expect(features.suggestedLanguage()).toBeNull();
    });

    it('keeps the language the API would serve this visitor', () => {
      loader.load().subscribe();

      httpMock.expectOne(url).flush({ localization: true, suggestedLanguage: 'EN' });

      expect(features.suggestedLanguage()).toBe('en');
    });

    it('is already set when localization turns on', () => {
      let suggestedWhenEnabled: string | null | undefined;
      loader.load().subscribe(() => (suggestedWhenEnabled = features.suggestedLanguage()));

      httpMock.expectOne(url).flush({ localization: true, suggestedLanguage: 'en' });

      expect(suggestedWhenEnabled).toBe('en');
    });

    it('parses a missing field as null (old API)', () => {
      loader.load().subscribe();

      httpMock.expectOne(url).flush({ localization: true });

      expect(features.localizationEnabled()).toBeTrue();
      expect(features.suggestedLanguage()).toBeNull();
    });

    it('ignores languages the product does not offer and invalid values', () => {
      loader.load().subscribe();
      httpMock.expectOne(url).flush({ localization: true, suggestedLanguage: 'pt' });
      expect(features.suggestedLanguage()).toBeNull();

      loader.load().subscribe();
      httpMock.expectOne(url).flush({ localization: true, suggestedLanguage: 42 });
      expect(features.suggestedLanguage()).toBeNull();
    });

    it('is null while localization is off', () => {
      loader.load().subscribe();

      httpMock.expectOne(url).flush({ localization: false, suggestedLanguage: 'en' });

      expect(features.suggestedLanguage()).toBeNull();
    });

    it('is null when the API fails', () => {
      loader.load().subscribe();

      httpMock.expectOne(url).flush('Not found', { status: 404, statusText: 'Not Found' });

      expect(features.suggestedLanguage()).toBeNull();
    });
  });
});
