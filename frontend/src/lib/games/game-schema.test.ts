import { createGameSchema, gameDataSchema, questionSchema } from './game-schema';

const validQuestion = () => ({
  text: '¿Cómo se llama el protagonista?',
  options: ['Crono', 'Marle', 'Lucca', 'Frog'],
  correctOption: 0,
});

const validGameData = () => ({
  name: 'Chrono Trigger',
  year: 1995,
  description: 'Viajes en el tiempo para salvar el mundo.',
  imageUrl: 'https://example.com/chrono.jpg',
  genreIds: [3],
  platformIds: [6],
});

/** Los mensajes de error de un resultado de zod, para comparar sin depender de la estructura. */
const messages = (result: { success: boolean; error?: { issues: { message: string }[] } }) =>
  result.error?.issues.map(({ message }) => message) ?? [];

describe('questionSchema', () => {
  it('acepta una pregunta válida y recorta los espacios', () => {
    const result = questionSchema.parse({
      ...validQuestion(),
      text: '  ¿Quién?  ',
      options: [' Crono ', 'Marle', 'Lucca', 'Frog'],
    });

    expect(result.text).toBe('¿Quién?');
    expect(result.options[0]).toBe('Crono');
  });

  it.each<[string, object, string]>([
    ['sin texto', { text: '   ' }, 'Escribí la pregunta.'],
    [
      'con un texto de 301 caracteres',
      { text: 'a'.repeat(301) },
      'La pregunta puede tener hasta 300 caracteres.',
    ],
    ['con una opción vacía', { options: ['Crono', '', 'Lucca', 'Frog'] }, 'Completá la opción.'],
    [
      'con una opción de 151 caracteres',
      { options: ['Crono', 'a'.repeat(151), 'Lucca', 'Frog'] },
      'Cada opción puede tener hasta 150 caracteres.',
    ],
    [
      'con opciones repetidas sin distinguir mayúsculas',
      { options: ['Crono', 'CRONO ', 'Lucca', 'Frog'] },
      'Las opciones no se pueden repetir.',
    ],
    ['sin opción correcta', { correctOption: undefined }, 'Marcá la opción correcta.'],
    ['con la correcta fuera de rango', { correctOption: 4 }, 'Marcá la opción correcta.'],
  ])('rechaza una pregunta %s', (_case, change, message) => {
    expect(messages(questionSchema.safeParse({ ...validQuestion(), ...change }))).toContain(
      message,
    );
  });

  it('exige exactamente 4 opciones', () => {
    const result = questionSchema.safeParse({
      ...validQuestion(),
      options: ['Uno', 'Dos', 'Tres'],
    });

    expect(result.success).toBe(false);
  });
});

describe('gameDataSchema', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-06-15T12:00:00Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('acepta datos válidos', () => {
    expect(gameDataSchema.safeParse(validGameData()).success).toBe(true);
  });

  it('acepta el año actual y rechaza el siguiente, según la fecha de hoy', () => {
    expect(gameDataSchema.safeParse({ ...validGameData(), year: 2026 }).success).toBe(true);
    expect(messages(gameDataSchema.safeParse({ ...validGameData(), year: 2027 }))).toContain(
      'El año no puede ser posterior a 2026.',
    );

    vi.setSystemTime(new Date('2027-01-02T12:00:00Z'));
    expect(gameDataSchema.safeParse({ ...validGameData(), year: 2027 }).success).toBe(true);
  });

  it.each<[string, object, string]>([
    ['sin nombre', { name: '  ' }, 'Escribí el nombre del juego.'],
    [
      'con un nombre de 101 caracteres',
      { name: 'a'.repeat(101) },
      'El nombre puede tener hasta 100 caracteres.',
    ],
    ['con un año anterior a 1970', { year: 1969 }, 'El año no puede ser anterior a 1970.'],
    ['con un año no entero', { year: 1998.5 }, 'El año tiene que ser un número entero.'],
    ['sin año', { year: Number.NaN }, 'Escribí el año de lanzamiento.'],
    ['sin descripción', { description: '' }, 'Escribí una descripción.'],
    [
      'con una descripción de 301 caracteres',
      { description: 'a'.repeat(301) },
      'La descripción puede tener hasta 300 caracteres.',
    ],
    [
      'con una imagen que no es http',
      { imageUrl: 'javascript:alert(1)' },
      'Pegá una URL http o https.',
    ],
    ['sin géneros', { genreIds: [] }, 'Elegí al menos un género.'],
    ['sin plataformas', { platformIds: [] }, 'Elegí al menos una plataforma.'],
  ])('rechaza un juego %s', (_case, change, message) => {
    expect(messages(gameDataSchema.safeParse({ ...validGameData(), ...change }))).toContain(
      message,
    );
  });
});

describe('createGameSchema', () => {
  it('exige al menos 3 preguntas', () => {
    const twoQuestions = { ...validGameData(), questions: [validQuestion(), validQuestion()] };

    expect(messages(createGameSchema.safeParse(twoQuestions))).toContain(
      'Cargá al menos 3 preguntas.',
    );
    expect(
      createGameSchema.safeParse({
        ...twoQuestions,
        questions: [...twoQuestions.questions, validQuestion()],
      }).success,
    ).toBe(true);
  });
});
