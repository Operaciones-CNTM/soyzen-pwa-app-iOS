import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PaywallPaymentReturnComponent } from './paywall-payment-return.component';

describe('PaywallPaymentReturnComponent', () => {
  let component: PaywallPaymentReturnComponent;
  let fixture: ComponentFixture<PaywallPaymentReturnComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PaywallPaymentReturnComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(PaywallPaymentReturnComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
