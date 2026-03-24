import { GamificationCardState } from "@shared/enums/gamification.enum";
import { GamificationHomeStateCard } from "@shared/interfaces/gamification.interface";

export const GAMIFICATION_DAILY_ACTIONS: string[] = [
  "Escuchar un audio",
  "Mirar un video",
  "Leer uno de nuestros articulos",
];

export const GAMIFICATION_PROGRESS_STATE_IMAGES: Record<
  GamificationCardState,
  string
> = {
  [GamificationCardState.COMPLETED]:
    "assets/images/gamification/sereno-win.svg",
  [GamificationCardState.LOST]:
    "assets/images/gamification/sereno-lose-danger.svg",
  [GamificationCardState.DANGER]:
    "assets/images/gamification/sereno-lose-danger.svg",
  [GamificationCardState.NEW]: "assets/images/gamification/sereno-neutral.svg",
  [GamificationCardState.FREEZE]:
    "assets/images/gamification/sereno-freeze.svg",
  [GamificationCardState.ACTIVE]:
    "assets/images/gamification/sereno-active.svg",
};

export const GAMIFICATION_HOME_STATE: Record<
  GamificationCardState,
  GamificationHomeStateCard
> = {
  [GamificationCardState.COMPLETED]: {
    image: "assets/images/gamification/sereno-win-home.svg",
    message: "Logro alcanzado. Sigue cultivando tu paz con Sereno.",
    invitation_message: "Nuevas insignias están en camino.",
  },
  [GamificationCardState.LOST]: {
    image: "assets/images/gamification/sereno-lose-danger-home.svg",
    message: "Cada día es una oportunidad para volver a tu centro.",
    invitation_message: "Retoma tu camino con calma hoy.",
  },
  [GamificationCardState.DANGER]: {
    image: "assets/images/gamification/sereno-lose-danger-home.svg",
    message: "Tu racha esta en peligro, sigue desbloqueando tu potencial.",
    invitation_message:
      "Sereno está perdiendo su brillo, ¿le regalas un momento?",
  },
  [GamificationCardState.NEW]: {
    image: "assets/images/gamification/sereno-neutral-home.svg",
    message:
      "Inicia ahora a cuidar de ti, realiza una actividad y progresa con Sereno.",
    invitation_message: "Aprende más de cómo funciona 🧘",
  },
  [GamificationCardState.FREEZE]: {
    image: "assets/images/gamification/sereno-freeze-home.svg",
    message:
      "Recuerda regalarte unos minutos de paz hoy, para mantener activa tu racha.",
    invitation_message: "Un pequeño paso hoy mantendrá a Sereno despierto.",
  },
  [GamificationCardState.ACTIVE]: {
    image: "assets/images/gamification/sereno-active-home.svg",
    message: "Constancia en movimiento. Vas por buen camino.",
    invitation_message: "Explora el camino que has recorrido.",
  },
};

export const GAMIFICATION_EMPTY_STATE = {
  title: "Activa tu progreso diario",
  description:
    "Completa una actividad diaria para comenzar tu racha y desbloquear insignias.",
  ctaLabel: "Reintentar",
};
