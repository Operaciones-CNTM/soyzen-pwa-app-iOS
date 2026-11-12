import { TestBed } from '@angular/core/testing';
import { ContentCountryService } from './content-country.service';

describe('ContentCountryService', () => {
  let service: ContentCountryService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ContentCountryService);
  });

  it('starts without a resolved country', () => {
    expect(service.resolvedCountry()).toBeNull();
  });

  it('stores ISO 3166-1 alpha-2 codes in upper case', () => {
    service.setResolvedCountry(' pe ');

    expect(service.resolvedCountry()).toBe('PE');
  });

  it('ignores invalid codes', () => {
    service.setResolvedCountry('CO');
    [undefined, null, '', 'VEN', 'P1', 42].forEach((code) => service.setResolvedCountry(code));

    expect(service.resolvedCountry()).toBe('CO');
  });
});
