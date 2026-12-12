/**
 * Saca las capturas del README (docs/screenshots/) con Playwright, sobre la app levantada en local
 * y con los datos del seed recién cargados. Usa el Edge instalado en el sistema, así no hace falta
 * descargar los navegadores de Playwright.
 *
 * Desde frontend/, con la API y la web corriendo:
 *   node --env-file=../backend/.env scripts/capture-screenshots.mts
 *
 * Deja datos en la base (un quiz en curso, dos aprobados y una calificación en revisión), así que
 * cada corrida necesita una base recién migrada y con el seed: conviene usar una base aparte.
 */
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { type APIRequestContext, type Browser, chromium, type Page } from '@playwright/test';

const BASE_URL = process.env.SCREENSHOTS_BASE_URL ?? 'http://localhost:3000';
const OUTPUT_DIR = path.resolve(import.meta.dirname, '../../docs/screenshots');
const VIEWPORT = { width: 1280, height: 860 };

interface Credentials {
  username: string;
  password: string;
}

interface GameSummary {
  id: string;
  name: string;
}

interface AdminQuestion {
  text: string;
  options: string[];
  correctOption: number;
}

interface QuizState {
  status: 'AVAILABLE' | 'IN_PROGRESS' | 'PASSED' | 'COOLDOWN';
  question?: { position: number; text: string; options: string[] };
}

function credentials(prefix: string): Credentials {
  const username = process.env[`${prefix}_USERNAME`];
  const password = process.env[`${prefix}_PASSWORD`];
  if (!username || !password) {
    throw new Error(`Faltan ${prefix}_USERNAME y ${prefix}_PASSWORD (corré con --env-file).`);
  }
  return { username, password };
}

async function expectOk(response: { ok(): boolean; status(): number; url(): string }) {
  if (!response.ok()) throw new Error(`${response.url()} respondió ${response.status()}`);
}

/** Una sesión propia (contexto con su cookie), ya iniciada si se pasan credenciales. */
async function session(browser: Browser, user?: Credentials) {
  const context = await browser.newContext({
    baseURL: BASE_URL,
    viewport: VIEWPORT,
    locale: 'es-AR',
  });
  if (user) await expectOk(await context.request.post('/api/auth/login', { data: user }));
  return context;
}

async function findGames(api: APIRequestContext): Promise<Map<string, string>> {
  const response = await api.get('/api/games?pageSize=100');
  await expectOk(response);
  const { items } = (await response.json()) as { items: GameSummary[] };
  return new Map(items.map((game) => [game.name, game.id]));
}

function gameId(games: Map<string, string>, name: string): string {
  const id = games.get(name);
  if (!id) throw new Error(`No está el juego "${name}": ¿corriste el seed?`);
  return id;
}

/** Aprueba el quiz respondiendo bien, con las respuestas correctas que ve un admin. */
async function passQuiz(player: APIRequestContext, admin: APIRequestContext, id: string) {
  const bank = await admin.get(`/api/admin/games/${id}/questions`);
  await expectOk(bank);
  const questions = (await bank.json()) as AdminQuestion[];

  let response = await player.post(`/api/games/${id}/quiz`);
  await expectOk(response);
  let state = (await response.json()) as QuizState;
  while (state.status === 'IN_PROGRESS' && state.question) {
    const { position, text, options } = state.question;
    const question = questions.find((candidate) => candidate.text === text);
    if (!question) throw new Error(`No encontré la pregunta "${text}" en el banco.`);
    const option = options.indexOf(question.options[question.correctOption]);
    response = await player.post(`/api/games/${id}/quiz/answers`, { data: { position, option } });
    await expectOk(response);
    state = (await response.json()) as QuizState;
  }
  if (state.status !== 'PASSED') throw new Error(`El quiz terminó en ${state.status}.`);
}

async function capture(page: Page, name: string) {
  // Las imágenes de los juegos vienen de afuera: se espera a que carguen antes de la captura.
  await page.waitForLoadState('networkidle');
  await page.screenshot({ path: path.join(OUTPUT_DIR, `${name}.png`) });
  process.stdout.write(`docs/screenshots/${name}.png\n`);
}

async function main() {
  const player = credentials('SEED_USER');
  const admin = credentials('SEED_ADMIN');

  await mkdir(OUTPUT_DIR, { recursive: true });
  const browser = await chromium.launch({ channel: 'msedge' });
  try {
    const visitor = await session(browser);
    const playerSession = await session(browser, player);
    const adminSession = await session(browser, admin);
    const games = await findGames(visitor.request);

    // 1. El catálogo, ordenado por promedio, como lo ve alguien sin cuenta.
    const home = await visitor.newPage();
    await home.goto('/');
    await home.getByText('Celeste').first().waitFor();
    await capture(home, '01-catalogo');

    // 2. El quiz: la primera de las 3 preguntas sorteadas, con una opción elegida.
    const quiz = await playerSession.newPage();
    await quiz.goto(`/juegos/${gameId(games, 'Hollow Knight')}/quiz`);
    await quiz.getByRole('button', { name: 'Empezar el quiz' }).click();
    await quiz.getByText('Pregunta 1 de 3').waitFor();
    await quiz.getByRole('radio').first().check();
    await capture(quiz, '02-quiz');

    // 3. Calificar con un puntaje atípico: el formulario pide la justificación.
    const celeste = gameId(games, 'Celeste');
    await passQuiz(playerSession.request, adminSession.request, celeste);
    const rating = await playerSession.newPage();
    await rating.goto(`/juegos/${celeste}`);
    await rating.getByRole('spinbutton', { name: 'Puntaje' }).fill('20');
    await rating
      .getByRole('textbox', { name: 'Justificación' })
      .fill(
        'Los controles no responden bien con el joystick que tengo y no pude pasar del capítulo 2.',
      );
    await rating.getByRole('textbox', { name: 'Justificación' }).scrollIntoViewIfNeeded();
    await capture(rating, '03-calificacion-atipica');

    // 4. La moderación: una calificación atípica de Doom, en revisión para un admin.
    const doom = gameId(games, 'Doom');
    await passQuiz(playerSession.request, adminSession.request, doom);
    await expectOk(
      await playerSession.request.post(`/api/games/${doom}/rating`, {
        data: {
          score: 30,
          justification: 'Mucho ruido y muy repetitivo: a la tercera hora ya era siempre lo mismo.',
        },
      }),
    );
    const moderation = await adminSession.newPage();
    await moderation.goto('/admin/calificaciones');
    await moderation.getByRole('link', { name: 'Doom' }).waitFor();
    await capture(moderation, '04-moderacion');
  } finally {
    await browser.close();
  }
}

await main();
