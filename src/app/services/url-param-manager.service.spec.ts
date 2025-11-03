import { TestBed } from '@angular/core/testing';

import { UrlParamManagerService } from './url-param-manager.service';

describe('UrlParamManagerService', () => {
  let service: UrlParamManagerService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(UrlParamManagerService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
