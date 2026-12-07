import createClient from 'openapi-fetch';
import type { paths } from './schema';

/**
 * En el navegador se habla con el mismo origen de Next, que reescribe `/api` al backend:
 * así la cookie de sesión es de primera parte y no hace falta CORS.
 * En el servidor de Next no hay origen propio, así que se va directo a API_URL.
 */
const baseUrl = typeof window === 'undefined' ? process.env.API_URL : window.location.origin;

/** Cliente tipado de la API, generado desde el OpenAPI del backend con `pnpm api:generate`. */
export const api = createClient<paths>({ baseUrl, credentials: 'same-origin' });
