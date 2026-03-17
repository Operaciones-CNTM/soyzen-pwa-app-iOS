import { StreakState } from "@shared/enums/gamification.enum";
import { GamificationHomeStateCard } from "@shared/interfaces/gamification.interface";

export const GAMIFICATION_DAILY_ACTIONS: string[] = [
  "Escuchar un audio",
  "Mirar un video",
  "Leer uno de nuestros articulos",
];

export const GAMIFICATION_PROGRESS_STATE_IMAGES: Record<StreakState, string> = {
  [StreakState.COMPLETED]: "assets/images/gamification/sereno-win.svg",
  [StreakState.LOST]: "assets/images/gamification/sereno-lose-danger.svg",
  [StreakState.DANGER]: "assets/images/gamification/sereno-lose-danger.svg",
  [StreakState.NONE]: "assets/images/gamification/sereno-neutral.svg",
  [StreakState.FREEZE]: "assets/images/gamification/sereno-freeze.svg",
  [StreakState.ACTIVE]: "assets/images/gamification/sereno-active.svg",
};

export const GAMIFICATION_HOME_STATE: Record<
  StreakState,
  GamificationHomeStateCard
> = {
  [StreakState.COMPLETED]: {
    image: "assets/images/gamification/sereno-win-home.svg",
    message: "Logro alcanzado. Sigue cultivando tu paz con Sereno.",
    invitation_message: "Nuevas insignias están en camino.",
  },
  [StreakState.LOST]: {
    image: "assets/images/gamification/sereno-lose-danger-home.svg",
    message: "No te preocupes, mañana será otro día.",
    invitation_message: "Retoma tu camino con calma hoy.",
  },
  [StreakState.DANGER]: {
    image: "assets/images/gamification/sereno-lose-danger-home.svg",
    message: "Tu racha esta en peligro, sigue desbloqueando tu potencial.",
    invitation_message:
      "Sereno está perdiendo su brillo, ¿le regalas un momento?",
  },
  [StreakState.NONE]: {
    image: "assets/images/gamification/sereno-neutral-home.svg",
    message:
      "Inicia ahora a cuidar de ti, realiza una actividad y progresa con Sereno.",
    invitation_message: "Aprende más de cómo funciona 🧘",
  },
  [StreakState.FREEZE]: {
    image: "assets/images/gamification/sereno-freeze-home.svg",
    message:
      "Recuerda regalarte unos minutos de paz hoy, para mantener activa tu racha.",
    invitation_message: "Un pequeño paso hoy mantendrá a Sereno despierto.",
  },
  [StreakState.ACTIVE]: {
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
