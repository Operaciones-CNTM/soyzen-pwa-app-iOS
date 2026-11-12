import { environment } from '../../../environments/environment';

/** `true` solo para peticiones a la API de SoyZen (`environment.apiUrl`). */
export const isSoyZenApiRequest = (url: string): boolean => {
  const apiUrl = environment.apiUrl.replace(/\/+$/, '');
  return url === apiUrl || url.startsWith(`${apiUrl}/`) || url.startsWith(`${apiUrl}?`);
};
