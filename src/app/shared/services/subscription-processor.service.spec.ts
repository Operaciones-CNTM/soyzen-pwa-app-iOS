import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { of, throwError } from 'rxjs';

import { 
  SubscriptionProcessorService, 
  SubscriptionContext, 
  SubscriptionConfig 
} from './subscription-processor.service';
import { AuthService } from './auth.service';

describe('SubscriptionProcessorService', () => {
  let service: SubscriptionProcessorService;
  let authServiceMock: jasmine.SpyObj<AuthService>;
  let routerMock: jasmine.SpyObj<Router>;
  let formBuilder: FormBuilder;

  beforeEach(() => {
    const authServiceSpy = jasmine.createSpyObj('AuthService', ['stripeSubscription']);
    const routerSpy = jasmine.createSpyObj('Router', ['navigate']);

    TestBed.configureTestingModule({
      providers: [
        SubscriptionProcessorService,
        FormBuilder,
        { provide: AuthService, useValue: authServiceSpy },
        { provide: Router, useValue: routerSpy }
      ]
    });

    service = TestBed.inject(SubscriptionProcessorService);
    authServiceMock = TestBed.inject(AuthService) as jasmine.SpyObj<AuthService>;
    routerMock = TestBed.inject(Router) as jasmine.SpyObj<Router>;
    formBuilder = TestBed.inject(FormBuilder);
  });

  afterEach(() => {
    // Limpiar localStorage después de cada test
    localStorage.clear();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('buildSubscriptionContext', () => {
    it('should build context correctly for logged user', () => {
      // Arrange
      localStorage.setItem('token', 'test-token');
      localStorage.setItem('selectedPlan', JSON.stringify({ id: 'plan-1', name: 'Premium' }));
      const user = { firstname: 'John', lastname: 'Doe', email: 'john@example.com' };

      // Act
      const context = service.buildSubscriptionContext(user);

      // Assert
      expect(context.hasToken).toBe(true);
      expect(context.isGuestEmail).toBe(false);
      expect(context.selectedPlan).toEqual({ id: 'plan-1', name: 'Premium' });
      expect(context.user).toEqual(user);
    });

    it('should detect guest email correctly', () => {
      // Arrange
      localStorage.setItem('email', 'guest@soyzenguest.com');
      const user = { email: 'guest@soyzenguest.com' };

      // Act
      const context = service.buildSubscriptionContext(user);

      // Assert
      expect(context.isGuestEmail).toBe(true);
    });
  });

  describe('processSubscription', () => {
    let mockContext: SubscriptionContext;
    let mockConfig: SubscriptionConfig;

    beforeEach(() => {
      mockContext = {
        hasToken: true,
        isGuestEmail: false,
        selectedPlan: { id: 'plan-1', productIdStripe: 'stripe-plan-1' },
        user: { firstname: 'John', lastname: 'Doe', email: 'john@example.com' }
      };

      mockConfig = {
        successRedirectUrl: '/paywall-pay-stripe',
        saveToken: false
      };
    });

    it('should process subscription successfully', (done) => {
      // Arrange
      const mockResponse = {
        responseStripe: { sessionId: 'session-123' },
        firstname: 'John',
        lastname: 'Doe',
        email: 'john@example.com',
        id: 123,
        tier: { name: 'Premium' }
      };

      authServiceMock.stripeSubscription.and.returnValue(of(mockResponse));

      // Act
      service.processSubscription(mockContext, undefined, mockConfig).subscribe(result => {
        // Assert
        expect(result.success).toBe(true);
        expect(result.shouldRedirect).toBe(true);
        expect(result.redirectUrl).toBe('/paywall-pay-stripe');
        expect(localStorage.getItem('name')).toBe('John');
        expect(localStorage.getItem('email')).toBe('john@example.com');
        expect(localStorage.getItem('stripeCheckoutData')).toBe(JSON.stringify({ sessionId: 'session-123' }));
        done();
      });
    });

    it('should handle missing selectedPlan', (done) => {
      // Arrange
      mockContext.selectedPlan = null;

      // Act
      service.processSubscription(mockContext, undefined, mockConfig).subscribe(result => {
        // Assert
        expect(result.success).toBe(false);
        expect(result.error).toBe('No hay plan seleccionado');
        done();
      });
    });

    it('should handle subscription error', (done) => {
      // Arrange
      const mockError = { error: { message: 'Payment failed' }, status: 400 };
      authServiceMock.stripeSubscription.and.returnValue(throwError(mockError));

      // Act
      service.processSubscription(mockContext, undefined, mockConfig).subscribe(result => {
        // Assert
        expect(result.success).toBe(false);
        expect(result.error).toEqual(mockError);
        expect(result.data.message).toBe('Payment failed');
        done();
      });
    });

    it('should handle missing responseStripe', (done) => {
      // Arrange
      const mockResponse = {
        firstname: 'John',
        lastname: 'Doe',
        email: 'john@example.com',
        id: 123
        // Missing responseStripe
      };

      authServiceMock.stripeSubscription.and.returnValue(of(mockResponse));

      // Act
      service.processSubscription(mockContext, undefined, mockConfig).subscribe(result => {
        // Assert
        expect(result.success).toBe(false);
        expect(result.error).toBe('No se recibieron datos de pago');
        done();
      });
    });
  });

  describe('processSubscription with FormGroup', () => {
    it('should process subscription with form data for non-logged user', (done) => {
      // Arrange
      const mockContext: SubscriptionContext = {
        hasToken: false,
        isGuestEmail: false,
        selectedPlan: { id: 'plan-1', productIdStripe: 'stripe-plan-1' }
      };

      const formGroup = formBuilder.group({
        firstname: ['Jane', Validators.required],
        lastname: ['Smith', Validators.required],
        email: ['jane@example.com', Validators.required],
        password: ['password123', Validators.required]
      });

      const mockResponse = {
        responseStripe: { sessionId: 'session-456' },
        firstname: 'Jane',
        lastname: 'Smith',
        email: 'jane@example.com',
        id: 456,
        token: 'new-token',
        tier: { name: 'Basic' }
      };

      authServiceMock.stripeSubscription.and.returnValue(of(mockResponse));

      const config = { saveToken: true };

      // Act
      service.processSubscription(mockContext, formGroup, config).subscribe(result => {
        // Assert
        expect(result.success).toBe(true);
        expect(authServiceMock.stripeSubscription).toHaveBeenCalledWith({
          firstname: 'Jane',
          lastname: 'Smith',
          email: 'jane@example.com',
          password: 'password123',
          productIdStripe: 'stripe-plan-1'
        });
        expect(localStorage.getItem('token')).toBe('new-token');
        done();
      });
    });
  });

  describe('executeRedirection', () => {
    it('should execute successful navigation', async () => {
      // Arrange
      routerMock.navigate.and.returnValue(Promise.resolve(true));

      // Act
      const result = await service.executeRedirection('/paywall-pay-stripe');

      // Assert
      expect(result).toBe(true);
      expect(routerMock.navigate).toHaveBeenCalledWith(['/paywall-pay-stripe']);
    });

    it('should fallback to window.location when navigation fails', async () => {
      // Arrange
      routerMock.navigate.and.returnValue(Promise.resolve(false));
      spyOnProperty(window, 'location', 'set');

      // Act
      const result = await service.executeRedirection('/paywall-pay-stripe');

      // Assert
      expect(result).toBe(false);
      expect(window.location).toBe('/paywall-pay-stripe');
    });
  });
});
