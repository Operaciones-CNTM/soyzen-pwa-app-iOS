import { PaymentMethod } from "../../pages/paywall/components/paywall-payment/paywall-payment.component";

export const PAYMENT_MOVISTAR: PaymentMethod = {
  id: "movistar",
  name: "Movistar",
  type: "mobile",
  logo: "assets/images/logo-movistarPaywall.svg",
  htmlId: "suscripcion-movistar",
};
export const PAYMENT_DIGITEL: PaymentMethod = {
  id: "digitel",
  name: "Digitel",
  type: "mobile",
  logo: "assets/images/logo-digitelPaywall.svg",
  htmlId: "suscripcion-digitel",
};
export const PAYMENT_CARD: PaymentMethod = {
  id: "card",
  name: "Tarjeta",
  type: "card",
  logo: "assets/images/logos-tdc.svg",
  htmlId: "suscripcion-tarjeta",
};

export const PAYMENT_METHODS: PaymentMethod[] = [PAYMENT_MOVISTAR, PAYMENT_DIGITEL, PAYMENT_CARD];
