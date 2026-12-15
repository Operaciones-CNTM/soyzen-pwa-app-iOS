import { Routes } from "@angular/router";
import { authGuard, unauthGuard } from "@shared/guards/auth.guard";
import { PhoneNumberComponent } from "./pages/phone-number/phone-number.component";
import { PlayerComponent } from "./pages/player/player.component";
import { BannerComponent } from "./pages/home/banner/banner.component";
import { DigitelRedirectGuard } from "./shared/guards/digitel-redirect.guard";
import { SocialRedirectGuard } from "./shared/guards/social-redirect.guard";
import { errorRoutes } from "./pages/error/error.routes";
import { onboardingRoutes } from "./pages/onboarding/onboarding.routes";
import { paywallResolver } from "./pages/paywall/resolvers/paywall.resolver";
import { bpLandingResolver } from "./shared/resolvers/bp-landing.resolver";
import { userDataGuard } from "@shared/guards/user-data.guard";
import { selectedPlanGuard } from "./pages/paywall/guards/selected-plan.guard";
import { paywallMobileNationalRedirectGuard } from "./pages/paywall/guards/paywall-mobile-national-redirect.guard";
import { validateTokenGuard } from "./pages/auth/reset/guards/validate-token.guard";
import { TypeConfigGlobal } from "@shared/interfaces/config-global.interface";

export const routes: Routes = [
  {
    path: "",
    redirectTo: "/home",
    pathMatch: "full",
  },
  /*{
    path:'landing',
    canActivate:[unauthGuard],
    component: LandingComponent
  },*/
  {
    path: "baja-suscripcion",
    canActivate: [DigitelRedirectGuard],
    loadComponent: () =>
      import("./pages/baja-digitel/baja-digitel.component").then(
        (m) => m.BajaDigitelComponent,
      ),
  },
  {
    path: "eliminar-cuenta",
    canActivate: [authGuard],
    loadComponent: () =>
      import("./pages/delete-account/delete-account.component").then(
        (m) => m.DeleteAccountComponent,
      ),
  },
  {
    path: "recursos/:category/:subCategory/:slug",
    canActivate: [DigitelRedirectGuard],
    loadComponent: () =>
      import("./pages/bibliotecas/biblioteca-details/biblioteca-details.component"),
  },
  {
    path: "paywall",
    canActivate: [DigitelRedirectGuard, paywallMobileNationalRedirectGuard],
    loadComponent: () =>
      import("./pages/paywall/paywall.component").then(
        (m) => m.PaywallComponent,
      ),
    resolve: {
      data: paywallResolver,
      bp: bpLandingResolver,
    },
    runGuardsAndResolvers: "paramsOrQueryParamsChange",
    data: {
      refreshStripeProducts: true,
    },
  },
  {
    path: "paywall-payment-mobile",
    loadComponent: () =>
      import("./pages/paywall-payment-mobile/paywall-payment-mobile.component").then(
        (m) => m.PaywallPaymentMobileComponent,
      ),
    resolve: {
      data: paywallResolver,
    },
  },
  {
    path: "paywall-payment-international",
    loadComponent: () =>
      import("./pages/paywall-payment-international/paywall-payment-international.component").then(
        (m) => m.PaywallPaymentInternationalComponent,
      ),
    canActivate: [selectedPlanGuard],
  },
  {
    path: "paywall-register",
    loadComponent: () =>
      import("./pages/paywall-register/paywall-register.component").then(
        (m) => m.PaywallRegisterComponent,
      ),
    canActivate: [selectedPlanGuard, userDataGuard],
  },
  {
    path: "paywall-pay-stripe",
    loadComponent: () =>
      import("./pages/paywall-pay-stripe/paywall-pay-stripe.component").then(
        (m) => m.PaywallPayStripeComponent,
      ),
    canActivate: [selectedPlanGuard],
  },
  {
    path: "paywall-payment-return",
    loadComponent: () =>
      import("./pages/paywall-payment-return/paywall-payment-return.component").then(
        (m) => m.PaywallPaymentReturnComponent,
      ),
  },
  {
    path: "auth",
    children: [
      {
        path: "native-google",
        loadComponent: () =>
          import("./pages/auth/native-google/native-google.component"),
      },
      {
        path: "",
        canActivate: [unauthGuard],
        children: [
          {
            path: "signup",
            loadComponent: () => import("./pages/auth/signup/signup.component"),
          },
          {
            path: "login",
            loadComponent: () => import("./pages/auth/login/login.component"),
          },
          {
            path: "account-success",
            loadComponent: () =>
              import("./pages/auth/signup/create_account_success/create_account_success.component"),
          },
          {
            path: "forget-password",
            loadComponent: () =>
              import("./pages/auth/forgot-password/forgot-password.component"),
          },
          {
            path: "recovery",
            loadComponent: () =>
              import("./pages/auth/recovery/recovery.component"),
          },
        ],
      },
      {
        path: "reset-password",
        canActivate: [validateTokenGuard],
        loadComponent: () => import("./pages/auth/reset/reset.component"),
      },
      {
        path: "success-reset",
        loadComponent: () =>
          import("./pages/auth/email-sent/email-sent.component"),
      },
      {
        path: "email-sent",
        loadComponent: () =>
          import("./pages/auth/check-email/check-email.component"),
      },
    ],
  },
  {
    path: "auth",
    children: [
      {
        path: "free-trial",
        redirectTo: "/paywall",
        pathMatch: "full",
      },
    ],
  },
  {
    path: "premium",
    children: [
      {
        path: "operator/:operator",
        canActivate: [DigitelRedirectGuard],
        loadComponent: () =>
          import("./pages/premium/operator/operator.component"),
      },
      {
        path: "subscription-success",
        loadComponent: () =>
          import("./pages/premium/subscription-success/subscription-success.component"),
      },
    ],
  },
  {
    path: "home",
    canActivate: [DigitelRedirectGuard],
    loadComponent: () =>
      import("./shared/components/layout/base_layout/base_layout.component"),
    children: [
      {
        path: "",
        loadComponent: () => import("./pages/home/home.component"),
      },
      {
        path: "section/:slug",
        loadComponent: () => import("./pages/explorar/explorar.component"),
      },
      {
        path: "contenido-no-disponible",
        loadComponent: () =>
          import("./pages/content-unavailable/content-unavailable.component"),
      },
      {
        path: "contenido-no-disponible/idioma",
        loadComponent: () =>
          import("./pages/content-unavailable/content-unavailable.component"),
        data: { reason: "language" },
      },
      {
        path: "pain-point/:painPointSlug",
        loadComponent: () => import("./pages/explorar/explorar.component"),
      },
      {
        path: "wellness-route/:wellnessRouteSlug",
        loadComponent: () => import("./pages/explorar/explorar.component"),
      },
      {
        path: "filter-category",
        loadComponent: () =>
          import("./pages/filter-category/filter-category.component"),
      },
      {
        path: "post/:slug/:idSection",
        loadComponent: () => import("./pages/post/post.component"),
      },

      {
        path: "post/:idPost",
        loadComponent: () => import("./pages/post/post.component"),
      },
    ],
  },
  {
    path: "home",
    canActivate: [DigitelRedirectGuard],
    children: [
      { path: ":category/:subCategory/:slug", component: PlayerComponent },
    ],
  },
  {
    path: "alta",
    canActivate: [DigitelRedirectGuard],
    loadComponent: () =>
      import("./pages/alta-bitel/alta-bitel.component").then(
        (m) => m.AltaBitelPageComponent,
      ),
  },

  {
    path: "baja",
    canActivate: [DigitelRedirectGuard],
    loadComponent: () =>
      import("./pages/baja-bitel/baja-bitel.component").then(
        (m) => m.BajaBitelPageComponent,
      ),
  },
  {
    path: "",
    canActivate: [DigitelRedirectGuard],
    loadComponent: () =>
      import("./shared/components/layout/base_layout/base_layout.component"),
    children: [
      {
        path: "programa/:slug",
        loadComponent: () =>
          import("./pages/program-detail/program-detail.component"),
      },
      {
        path: "landings/2025/test-amor",
        loadComponent: () => import("./pages/typeform/typeform.component"),
      },
      {
        path: "landings/2025/test-lenguaje-amor",
        loadComponent: () => import("./pages/typeform/typeform.component"),
      },
      {
        path: "landings/2025/calendario-lunar",
        loadComponent: () => import("./pages/typeform/typeform.component"),
      },
      {
        path: "landings/2025/manejo-efectivo-del-estres",
        loadComponent: () => import("./pages/typeform/typeform.component"),
      },
      {
        path: "landings/2025/cual-es-tu-gema-del-alma",
        loadComponent: () => import("./pages/typeform/typeform.component"),
      },
      {
        path: "explorar",
        loadComponent: () => import("./pages/explorar/explorar.component"),
      },
      {
        path: "recursos",
        loadComponent: () =>
          import("./pages/bibliotecas/biblioteca/biblioteca.component"),
      },

      {
        path: "profile",
        canActivate: [authGuard],
        loadComponent: () => import("./pages/profile/profile.component"),
      },
      {
        path: "terminos-y-condiciones",
        loadComponent: () =>
          import("./shared/components/term-conditions/term-conditions.component").then(
            (m) => m.TermConditionsComponent,
          ),
        data: {
          type: TypeConfigGlobal.TermsAndConditions,
          title: "Términos y Condiciones",
        },
      },
      {
        path: "politicas-cookies",
        loadComponent: () =>
          import("./shared/components/term-conditions/term-conditions.component").then(
            (m) => m.TermConditionsComponent,
          ),
        data: {
          type: TypeConfigGlobal.CookiePolicy,
          title: "Políticas de Cookies",
        },
      },
      {
        path: "terminos-y-condiciones-try-and-buy",
        loadComponent: () =>
          import("./shared/components/term-conditions/term-conditions.component").then(
            (m) => m.TermConditionsComponent,
          ),
        data: {
          type: TypeConfigGlobal.TermsAndConditionsTryAndBuy,
          title: "T&C período de prueba gratuito",
        },
      },
      {
        path: "politicas-privacidad",
        loadComponent: () =>
          import("./shared/components/term-conditions/term-conditions.component").then(
            (m) => m.TermConditionsComponent,
          ),
        data: {
          type: TypeConfigGlobal.PrivacyPolicy,
          title: "Políticas de Privacidad",
        },
      },
      ...errorRoutes,
    ],
  },
  ...onboardingRoutes,
  {
    path: "motivacion-diaria",
    component: BannerComponent,
    canActivate: [DigitelRedirectGuard, SocialRedirectGuard],
  },
  {
    path: "motivacion-diaria/**",
    component: BannerComponent,
    canActivate: [DigitelRedirectGuard, SocialRedirectGuard],
  },
  {
    path: ":encodedPhoneNumber",
    component: PhoneNumberComponent,
  },
  {
    path: "**",
    redirectTo: "404",
    pathMatch: "full",
  },
];
