import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { EventCatcherService } from '@shared/services/event-catcher.service';
import { environment } from '../../../../../environments/environment';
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
  });

  afterEach(() => http.verify());

  it('sends the anonymous id and returns the cards', () => {
    let actual: unknown[] = [];
    service.getForYou().subscribe((posts) => (actual = posts));
    const request = http.expectOne(url);
    expect(request.request.headers.get('x-anonymous-id')).toBe('device-1');
    request.flush([{ id: 1 }]);
    expect(actual).toEqual([{ id: 1 }]);
  });

  it('returns an empty list when the API fails', () => {
    let actual: unknown[] | undefined;
    service.getForYou().subscribe((posts) => (actual = posts));
    http.expectOne(url).flush('boom', { status: 502, statusText: 'Bad Gateway' });
    expect(actual).toEqual([]);
  });
});
