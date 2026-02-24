import { Routes } from "@angular/router";
import { unauthGuard } from "@shared/guards/auth.guard";
import { PhoneNumberComponent } from "./pages/phone-number/phone-number.component";
import { PlayerComponent } from "./pages/player/player.component";
import { BannerComponent } from "./pages/home/banner/banner.component";
import { SocialRedirectGuard } from "./shared/guards/social-redirect.guard";
import { errorRoutes } from "./pages/error/error.routes";
import { onboardingRoutes } from "./pages/onboarding/onboarding.routes";
import { paywallResolver } from "./pages/paywall/resolvers/paywall.resolver";
import { userDataGuard } from "@shared/guards/user-data.guard";
import { selectedPlanGuard } from "./pages/paywall/guards/selected-plan.guard";
import { menuResolver } from "./pages/home/header/resolvers/menu.resolver";
import { validateTokenGuard } from "./pages/auth/reset/guards/validate-token.guard";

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
    loadComponent: () =>
      import("./pages/baja-digitel/baja-digitel.component").then(
        (m) => m.BajaDigitelComponent
      ),
  },
  {
    path: "recursos/:category/:subCategory/:slug",
    loadComponent: () =>
      import(
        "./pages/bibliotecas/biblioteca-details/biblioteca-details.component"
      ),
  },
  {
    path: "paywall",
    loadComponent: () =>
      import("./pages/paywall/paywall.component").then(
        (m) => m.PaywallComponent
      ),
    resolve: {
      data: paywallResolver,
    },
    data: {
      refreshStripeProducts: true,
    },
  },
  {
    path: "paywall-payment-mobile",
    loadComponent: () =>
      import(
        "./pages/paywall-payment-mobile/paywall-payment-mobile.component"
      ).then((m) => m.PaywallPaymentMobileComponent),
    resolve: {
      data: paywallResolver,
    },
  },
  {
    path: "paywall-payment-international",
    loadComponent: () =>
      import(
        "./pages/paywall-payment-international/paywall-payment-international.component"
      ).then((m) => m.PaywallPaymentInternationalComponent),
    canActivate: [selectedPlanGuard],
  },
  {
    path: "paywall-register",
    loadComponent: () =>
      import("./pages/paywall-register/paywall-register.component").then(
        (m) => m.PaywallRegisterComponent
      ),
    canActivate: [selectedPlanGuard, userDataGuard],
  },
  {
    path: "paywall-pay-stripe",
    loadComponent: () =>
      import("./pages/paywall-pay-stripe/paywall-pay-stripe.component").then(
        (m) => m.PaywallPayStripeComponent
      ),
    canActivate: [selectedPlanGuard],
  },
  {
    path: "paywall-payment-return",
    loadComponent: () =>
      import(
        "./pages/paywall-payment-return/paywall-payment-return.component"
      ).then((m) => m.PaywallPaymentReturnComponent),
  },
  {
    path: "auth",
    children: [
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
              import(
                "./pages/auth/signup/create_account_success/create_account_success.component"
              ),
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
        loadComponent: () =>
          import("./pages/auth/signup/free-trial/free-trial.component"),
        resolve: {
          data: paywallResolver,
        },
      },
    ],
  },
  {
    path: "premium",
    children: [
      {
        path: "operator/:operator",
        loadComponent: () =>
          import("./pages/premium/operator/operator.component"),
      },
      {
        path: "subscription-success",
        loadComponent: () =>
          import(
            "./pages/premium/subscription-success/subscription-success.component"
          ),
      },
    ],
  },
  {
    path: "home",
    resolve: {
      menu: menuResolver,
    },
    loadComponent: () =>
      import("./shared/components/layout/base_layout/base_layout.component"),
    children: [
      {
        path: "",
        loadComponent: () => import("./pages/home/home.component"),
      },
      {
        path: "section/:slug",
        loadComponent: () =>
          import("./pages/section-detail/section-detail.component"),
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
    resolve: {
      menu: menuResolver,
    },
    children: [
      { path: ":category/:subCategory/:slug", component: PlayerComponent },
    ],
  },
  {
    path: "alta",
    loadComponent: () =>
      import("./pages/alta-bitel/alta-bitel.component").then(
        (m) => m.AltaBitelPageComponent
      ),
    resolve: {
      menu: menuResolver,
    },
  },

  {
    path: "baja",
    loadComponent: () =>
      import("./pages/baja-bitel/baja-bitel.component").then(
        (m) => m.BajaBitelPageComponent
      ),
    resolve: {
      menu: menuResolver,
    },
  },
  {
    path: "",
    loadComponent: () =>
      import("./shared/components/layout/base_layout/base_layout.component"),
    resolve: {
      menu: menuResolver,
    },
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
        path: "recursos",
        loadComponent: () =>
          import("./pages/bibliotecas/biblioteca/biblioteca.component"),
      },

      {
        path: "profile",
        loadComponent: () => import("./pages/profile/profile.component"),
      },
      {
        path: "terminos-y-condiciones",
        loadComponent: () =>
          import(
            "./shared/components/term-conditions/term-conditions.component"
          ).then((m) => m.TermConditionsComponent),
      },
      ...errorRoutes,
    ],
  },
  ...onboardingRoutes,
  {
    path: "motivacion-diaria",
    component: BannerComponent,
    canActivate: [SocialRedirectGuard],
  },
  {
    path: "motivacion-diaria/**",
    component: BannerComponent,
    canActivate: [SocialRedirectGuard],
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
