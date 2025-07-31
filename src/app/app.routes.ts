import { Routes } from '@angular/router';
import { LandingComponent } from './pages/landing/landing.component';
import { authGuard, unauthGuard } from '@shared/guards/auth.guard';
import { PhoneNumberComponent } from './pages/phone-number/phone-number.component';
import { PlayerComponent } from './pages/player/player.component';
import { BannerComponent } from './pages/home/banner/banner.component';
import { SocialRedirectGuard } from './shared/guards/social-redirect.guard';
import { errorRoutes } from './pages/error/error.routes';
import { paywallResolver } from './pages/paywall/resolvers/paywall.resolver';

export const routes: Routes = [

  {
    path:'',
    redirectTo: '/home',
    pathMatch: 'full'
  },
  {
    path:'landing',
    canActivate:[unauthGuard],
    component: LandingComponent
  },
  {
    path:'test',
    loadComponent: () => import('./pages/test/test.component')
  },
  {
    path:'test-constructor',
    loadComponent: () => import('./pages/test/test-constructor/test-constructor.component')
  },
  {
    path:'send_test_email',
    loadComponent: () => import('./pages/test/sent_test_email/sent_test_email.component')
  },
  {
    path:'baja-suscripcion',
    loadComponent: () => import('./pages/baja-digitel/baja-digitel.component').then(m => m.BajaDigitelComponent)
  },
  {
    path:'recursos/:category/:subCategory/:slug',
    loadComponent: () => import('./pages/bibliotecas/biblioteca-details/biblioteca-details.component')
  },
  {
    path:'paywall',
    loadComponent: () => import('./pages/paywall/paywall.component').then(m => m.PaywallComponent),
    resolve: {
      data: paywallResolver
    }
  },
  {
    path:'paywall-payment-mobile',
    loadComponent: () => import('./pages/paywall-payment-mobile/paywall-payment-mobile.component').then(m => m.PaywallPaymentMobileComponent)
  },
  {
    path:'paywall-payment-international',
    loadComponent: () => import('./pages/paywall-payment-international/paywall-payment-international.component').then(m => m.PaywallPaymentInternationalComponent)
  },
  {
    path:'paywall-register',
    loadComponent: () => import('./pages/paywall-register/paywall-register.component').then(m => m.PaywallRegisterComponent)
  },
  {
    path:'paywall-pay-stripe',
    loadComponent: () => import('./pages/paywall-pay-stripe/paywall-pay-stripe.component').then(m => m.PaywallPayStripeComponent)
  },
  {
    path:'paywall-payment-return',
    loadComponent: () => import('./pages/paywall-payment-return/paywall-payment-return.component').then(m => m.PaywallPaymentReturnComponent)
  },
  {
    path:'auth',
    canActivate:[unauthGuard],
    children:[
      {
        path:'signup',
        loadComponent: () => import('./pages/auth/signup/signup.component')
      },
      {
        path:'login',
        loadComponent: () => import('./pages/auth/login/login.component')
      },
      {
        path:'account-success',
        loadComponent: () => import('./pages/auth/signup/create_account_success/create_account_success.component')
      },
      {
        path:'forget-password',
        loadComponent: () => import('./pages/auth/forgot-password/forgot-password.component')
      },
      {
        path:'recovery',
        loadComponent: () => import('./pages/auth/recovery/recovery.component')
      },
      {
        path:'reset-password',
        loadComponent: () => import('./pages/auth/reset/reset.component')
      },
      {
        path:'reset-password/:token',
        loadComponent: () => import('./pages/auth/reset/reset.component')
      },
      {
        path:'success-reset',
       
        loadComponent: () => import('./pages/auth/email-sent/email-sent.component')
      },
      {
        path:'email-sent',
   
        loadComponent: () => import('./pages/auth/check-email/check-email.component')
      },
   
    ]
  },
  {
    path:'auth',
    children:[
      {
        path:'free-trial',
        loadComponent: () => import('./pages/auth/signup/free-trial/free-trial.component')
      }
    ]
  },
  {
    path:"premium",
    children:[
      {
        path:"",
        loadComponent: () => import('./pages/premium/enter_premium/enter_premium.component')
      },
      {
        path:"subscribe_card",
        loadComponent: () => import('./pages/premium/subscribe_card/subscribe_card.component')
      },
      {
        path:"subscribe_operator",
        loadComponent: () => import('./pages/premium/subscribe_operator/subscribe_operator.component')
      },
      {
        path:"operator/:operator",
        loadComponent: () => import('./pages/premium/operator/operator.component')
      },
      {
        path:"subscription-success",
        loadComponent: () => import('./pages/premium/subscription-success/subscription-success.component')
      }
    ]
  },
  {
    path:'home',
    loadComponent: () => import('./shared/components/layout/base_layout/base_layout.component'),
    children:[
      {
        path:'',
        loadComponent: () => import('./pages/home/home.component'),
       
      },
      {
        path:'yoga',
        loadComponent: () => import('./pages/yoga/yoga.component')
      },
      // {
      //   path:'section/:id',
      //   loadComponent: () => import('./pages/section-detail/section-detail.component')
      // },
      {
        path:'section/:slug',
        loadComponent: () => import('./pages/section-detail/section-detail.component')
      },
      {
        path:'filter-category',
        loadComponent: () => import('./pages/filter-category/filter-category.component')
      },

      // {
      //   path:'post/:idPost/:idSection',
      //   loadComponent: () => import('./pages/post/post.component')
      // },
      {
        path:'post/:slug/:idSection',
        loadComponent: () => import('./pages/post/post.component')
      },

      {
        path:'post/:idPost',
        loadComponent: () => import('./pages/post/post.component')
      },

      {
        path:'audioplayer',
        loadComponent: () => import('./pages/audio-player/audio-player.component')
      },
      {
        path:'videoplayer',
        loadComponent: () => import('./pages/videoplayer/videoplayer.component')
      },
    ]
  },
  {
    path:'home',
    children:[  { path: ':category/:subCategory/:slug', component: PlayerComponent },]
  },
  {
    path:'',
    loadComponent: () => import('./shared/components/layout/base_layout/base_layout.component'),
    children:[
      {
        path:'programa/:slug',
        loadComponent: () => import('./pages/program-detail/program-detail.component')
      },
      {
        path:'landings/2025/test-amor',
        loadComponent: () => import('./pages/typeform/typeform.component')
      },
      {
        path:'landings/2025/test-lenguaje-amor',
        loadComponent: () => import('./pages/typeform/typeform.component')
      },
      {
        path:'landings/2025/calendario-lunar',
        loadComponent: () => import('./pages/typeform/typeform.component')
      },
      {
        path:'landings/2025/manejo-efectivo-del-estres',
        loadComponent: () => import('./pages/typeform/typeform.component')
      },
      {
        path:'landings/2025/cual-es-tu-gema-del-alma',
        loadComponent: () => import('./pages/typeform/typeform.component')
      },
      {
        path:'recursos',
        loadComponent: () => import('./pages/bibliotecas/biblioteca/biblioteca.component')
      },
     
      {
        path:'profile',
        loadComponent: () => import('./pages/profile/profile.component')
      },
      ...errorRoutes,
    ]
  },
  {
    path: 'motivacion-diaria',
    component: BannerComponent,
    canActivate: [SocialRedirectGuard]
  },
  {
    path: 'motivacion-diaria/**',
    component: BannerComponent,
    canActivate: [SocialRedirectGuard]
  },
  {
    path: ':encodedPhoneNumber',
    component: PhoneNumberComponent
  },
  {
    path: '**',
    redirectTo: '404',
    pathMatch: 'full'
  }
];
