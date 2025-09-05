import { PaymentMethod } from "../../pages/paywall/components/paywall-payment/paywall-payment.component";

export const PAYMENT_MOVISTAR: PaymentMethod = {
  id: "movistar",
  name: "Movistar",
  type: "mobile",
  logo: "assets/images/logo-movistarPaywall.svg",
  htmlId: "suscripcion-movistar",
  url: "/premium/operator/movistar",
  logoOperator: "/assets/images/logo-movistarNew.svg",
  countryCode: "VE",
  phoneCountryCode: "58"

};
export const PAYMENT_DIGITEL: PaymentMethod = {
  id: "digitel",
  name: "Digitel",
  type: "mobile",
  logo: "assets/images/logo-digitelPaywall.svg",
  htmlId: "suscripcion-digitel",
  url: "/premium/operator/digitel",
  logoOperator: "/assets/images/logo-digitelNew.svg",
  countryCode: "VE",
  phoneCountryCode: "58"

};
export const PAYMENT_CARD: PaymentMethod = {
  id: "card",
  name: "Tarjeta",
  type: "card",
  logo: "assets/images/logos-tdc.svg",
  htmlId: "suscripcion-tarjeta",
  url: "/premium/operator/card",
  logoOperator: "",
  countryCode: "",
  phoneCountryCode: ""
};
export const PAYMENT_BITEL: PaymentMethod = {
  id: "bitel",
  name: "Bitel",
  type: "mobile",
  logo: "assets/images/logo-bitel.png",
  htmlId: "suscripcion-bitel",
  url: "/premium/operator/bitel",
  logoOperator: "assets/images/logo-bitel.png",
  countryCode: "PE",
  phoneCountryCode: "51"
};
export const PAYMENT_METHODS: PaymentMethod[] = [PAYMENT_MOVISTAR, PAYMENT_DIGITEL, PAYMENT_CARD];
export const PAYMENT_METHODS_PE: PaymentMethod[] = [PAYMENT_BITEL, PAYMENT_CARD];
export const PAYMENT_METHODS_ALL: PaymentMethod[] = [PAYMENT_MOVISTAR, PAYMENT_DIGITEL, PAYMENT_CARD, PAYMENT_BITEL];
export const COUNTRIES_PAYMENTS_NATIONAL: string[] = ["VE", "PE"];