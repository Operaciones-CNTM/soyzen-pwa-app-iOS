export {};

declare global {
  interface Window {
    Weglot?: {
      initialize: (config: unknown) => void;
      switchTo?: (language: string) => Promise<void> | void;
      getCurrentLang?: () => string;
      getLanguageName?: (code: string) => string;
      getBestAvailableLanguage?: () => string;
      on?: (eventName: string, callback: (...args: unknown[]) => void) => void;
      options?: {
        language_from?: string;
        originalLanguage?: string;
        destinationLanguages?: string[] | string;
        languages?: unknown[];
      };
      data?: {
        request_url_language?: string;
      };
      languages?: unknown;
    };
    __weglotInitialized?: boolean;
  }
}
