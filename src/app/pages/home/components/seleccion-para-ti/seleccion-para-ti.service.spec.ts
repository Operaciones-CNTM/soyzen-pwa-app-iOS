import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { EventCatcherService } from '@shared/services/event-catcher.service';
import { environment } from '../../../../../environments/environment';
import { ForYouResult } from './seleccion-para-ti.model';
import { SeleccionParaTiService } from './seleccion-para-ti.service';

describe('SeleccionParaTiService', () => {
  let service: SeleccionParaTiService;
  let http: HttpTestingController;
  const url = `${environment.apiUrl}/recommendations/for-you`;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: EventCatcherService, useValue: { getAnonymousId: () => 'device-1' } },
      ],
    });
    service = TestBed.inject(SeleccionParaTiService);
    http = TestBed.inject(HttpTestingController);
    spyOn(console, 'error');
  });

  afterEach(() => http.verify());

  function flush(
    body: string | Object | null,
    options?: { status: number; statusText: string },
  ): ForYouResult | undefined {
    let actual: ForYouResult | undefined;
    service.getForYou().subscribe((result) => (actual = result));
    http.expectOne(url).flush(body, options);
    return actual;
  }

  it('sends the anonymous id and returns the cards', () => {
    let actual: ForYouResult | undefined;
    service.getForYou().subscribe((result) => (actual = result));
    const request = http.expectOne(url);
    expect(request.request.headers.get('x-anonymous-id')).toBe('device-1');
    request.flush([{ id: 1 }]);
    expect(actual).toEqual({ status: 'loaded', posts: [{ id: 1 }] } as unknown as ForYouResult);
  });

  it('reports an empty response as loaded without content', () => {
    const actual = flush([]);
    expect(actual).toEqual({ status: 'loaded', posts: [] });
    expect(console.error).not.toHaveBeenCalled();
  });

  it('reports a 429 as an error instead of an empty list', () => {
    const actual = flush('rate limited', { status: 429, statusText: 'Too Many Requests' });
    expect(actual).toEqual({ status: 'error', httpStatus: 429 });
    expect(console.error).toHaveBeenCalled();
  });

  it('reports a 500 as an error instead of an empty list', () => {
    const actual = flush('boom', { status: 500, statusText: 'Internal Server Error' });
    expect(actual).toEqual({ status: 'error', httpStatus: 500 });
  });

  it('reports a 401 as an error instead of an empty list', () => {
    const actual = flush('unauthorized', { status: 401, statusText: 'Unauthorized' });
    expect(actual).toEqual({ status: 'error', httpStatus: 401 });
  });

  it('logs the failing http status so a failure is visible in the console', () => {
    flush('boom', { status: 502, statusText: 'Bad Gateway' });
    const [message] = (console.error as jasmine.Spy).calls.mostRecent().args as [string];
    expect(message).toContain('/recommendations/for-you');
    expect(message).toContain('502');
  });
});
