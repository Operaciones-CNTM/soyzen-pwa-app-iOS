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
});
