import { TestBed } from '@angular/core/testing';
import { CanActivateFn } from '@angular/router';

import { selectedPlanGuard } from './selected-plan.guard';

describe('selectedPlanGuard', () => {
  const executeGuard: CanActivateFn = (...guardParameters) => 
      TestBed.runInInjectionContext(() => selectedPlanGuard(...guardParameters));

  beforeEach(() => {
    TestBed.configureTestingModule({});
  });

  it('should be created', () => {
    expect(executeGuard).toBeTruthy();
  });
});
