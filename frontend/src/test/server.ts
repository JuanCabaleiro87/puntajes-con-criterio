import { setupServer } from 'msw/node';

/** Servidor de MSW compartido. Cada test define sus respuestas con `server.use(...)`. */
export const server = setupServer();
