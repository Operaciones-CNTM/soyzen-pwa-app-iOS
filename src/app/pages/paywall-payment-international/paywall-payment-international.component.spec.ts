import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PaywallPaymentInternationalComponent } from './paywall-payment-international.component';

describe('PaywallPaymentInternationalComponent', () => {
  let component: PaywallPaymentInternationalComponent;
  let fixture: ComponentFixture<PaywallPaymentInternationalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PaywallPaymentInternationalComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(PaywallPaymentInternationalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
