import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PaywallPayStripeComponent } from './paywall-pay-stripe.component';

describe('PaywallPayStripeComponent', () => {
  let component: PaywallPayStripeComponent;
  let fixture: ComponentFixture<PaywallPayStripeComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PaywallPayStripeComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(PaywallPayStripeComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
