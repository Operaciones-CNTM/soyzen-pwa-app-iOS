import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PaywallPaymentMobileComponent } from './paywall-payment-mobile.component';

describe('PaywallPaymentMobileComponent', () => {
  let component: PaywallPaymentMobileComponent;
  let fixture: ComponentFixture<PaywallPaymentMobileComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PaywallPaymentMobileComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(PaywallPaymentMobileComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
