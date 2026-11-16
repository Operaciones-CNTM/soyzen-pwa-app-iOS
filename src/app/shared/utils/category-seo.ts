import { LocalizedText } from "../services/page-title.service";

export interface CategorySeo {
  title: LocalizedText;
  description: LocalizedText;
}

/** SEO de las páginas de categoría, por slug. */
export const CATEGORY_SEO: Readonly<Record<string, CategorySeo>> = {
  astrologia: {
    title: {
      es: "Taroscopo semanal | SoyZen",
      en: "Weekly tarot horoscope | SoyZen",
    },
    description: {
      es: "Descubre tu taroscopo semanal en SoyZen y conecta con la energía del momento. Prácticas de mindfulness y guía espiritual para tu bienestar.",
      en: "Discover your weekly tarot horoscope on SoyZen and connect with the energy of the moment. Mindfulness practices and spiritual guidance for your wellbeing.",
    },
  },
  yoga: {
    title: {
      es: "Clases de yoga online | SoyZen",
      en: "Online yoga classes | SoyZen",
    },
    description: {
      es: "Explora nuestras clases de yoga online para mejorar tu bienestar físico y mental. Practica con instructores expertos y conecta con tu equilibrio interior.",
      en: "Explore our online yoga classes to improve your physical and mental wellbeing. Practice with expert instructors and connect with your inner balance.",
    },
  },
  meditacion: {
    title: {
      es: "Meditación guiada online | SoyZen",
      en: "Online guided meditation | SoyZen",
    },
    description: {
      es: "Únete a nuestras meditaciones guiadas online en SoyZen. Relájate, reduce el estrés y encuentra paz interior con prácticas sencillas.",
      en: "Join our online guided meditations on SoyZen. Relax, reduce stress and find inner peace with simple practices.",
    },
  },
  "paz-mental": {
    title: {
      es: "Ejercicios para la paz mental | SoyZen",
      en: "Exercises for peace of mind | SoyZen",
    },
    description: {
      es: "Encuentra ejercicios para la paz mental en SoyZen. Con nuestros psicólogos, relájate y equilibra tu mente en cualquier momento y lugar.",
      en: "Find exercises for peace of mind on SoyZen. With our psychologists, relax and balance your mind anytime, anywhere.",
    },
  },
};
