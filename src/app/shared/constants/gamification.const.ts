import { GamificationBadgeDefinition } from "@shared/interfaces/gamification.interface";

export const GAMIFICATION_BADGE_DEFINITIONS: GamificationBadgeDefinition[] = [
  {
    code: "streak-day-1",
    name: "Primer paso",
    description: "1 dia",
    displayOrder: 1,
  },
  {
    code: "streak-day-3",
    name: "Compromiso",
    description: "3 dias",
    displayOrder: 2,
  },
  {
    code: "streak-day-7",
    name: "Constancia",
    description: "7 dias",
    displayOrder: 3,
  },
  {
    code: "streak-day-14",
    name: "Ritmo",
    description: "14 dias",
    displayOrder: 4,
  },
  {
    code: "streak-day-21",
    name: "Habito",
    description: "21 dias",
    displayOrder: 5,
  },
  {
    code: "streak-day-30",
    name: "Maestria",
    description: "30 dias",
    displayOrder: 6,
  },
];

export const GAMIFICATION_DAILY_ACTIONS: string[] = [
  "Escuchar un audio",
  "Mirar un video",
  "Leer uno de nuestros articulos",
];

export const GAMIFICATION_EMPTY_STATE = {
  title: "Activa tu progreso diario",
  description:
    "Completa una actividad diaria para comenzar tu racha y desbloquear insignias.",
  ctaLabel: "Reintentar",
};

export const GAMIFICATION_DEFAULT_MESSAGE =
  "Cada dia que completas tu reto es un paso mas hacia una version mas consciente de ti.";

export const GAMIFICATION_BADGES_TO_RENDER = 6;
