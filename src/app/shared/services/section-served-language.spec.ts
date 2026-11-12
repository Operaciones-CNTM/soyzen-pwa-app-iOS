import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Post } from '@interfaces/post';
import { SectionService } from './section.service';

describe('SectionService served language', () => {
  let service: SectionService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    service = TestBed.inject(SectionService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('keeps the Content-Language of a post read by id', () => {
    let actual: Post | undefined;
    service.getPost(135).subscribe((post) => (actual = post));

    http
      .expectOne((req) => req.url.endsWith('/posts/135'))
      .flush({ id: 135, postDetail: { content: 'hello' } }, { headers: { 'Content-Language': 'en' } });

    expect(actual?.servedLanguage).toBe('en');
    expect(actual?.postDetail.content).toBe('hello');
  });

  it('keeps the Content-Language of a post read by slug', () => {
    let actual: Post | undefined;
    service.getPost2('a/b/c').subscribe((post) => (actual = post));

    http
      .expectOne((req) => req.url.includes('/posts/slug/'))
      .flush({ id: 1, postDetail: { content: 'hola' } }, { headers: { 'Content-Language': 'es' } });

    expect(actual?.servedLanguage).toBe('es');
  });

  it('leaves it empty when the API does not declare it', () => {
    let actual: Post | undefined;
    service.getPost(7).subscribe((post) => (actual = post));

    http.expectOne((req) => req.url.endsWith('/posts/7')).flush({ id: 7, postDetail: {} });

    expect(actual?.servedLanguage).toBeNull();
  });
});
