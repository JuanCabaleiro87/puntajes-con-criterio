import { resolveRedirect, type Session } from './redirect';

const noSession: Session = null;
const user: Session = { role: 'USER' };
const admin: Session = { role: 'ADMIN' };

describe('resolveRedirect', () => {
  it.each(['/admin', '/admin/juegos'])(
    'sin sesión, %s manda a ingresar y recuerda adónde volver',
    (path) => {
      expect(resolveRedirect(path, noSession)).toBe(`/ingresar?next=${encodeURIComponent(path)}`);
    },
  );

  it.each(['/admin', '/admin/juegos'])('con rol USER, %s manda a la página inicial', (path) => {
    expect(resolveRedirect(path, user)).toBe('/');
  });

  it('con rol ADMIN, /admin pasa', () => {
    expect(resolveRedirect('/admin', admin)).toBeNull();
  });

  it.each([
    ['/ingresar', user],
    ['/registro', user],
    ['/ingresar', admin],
    ['/registro', admin],
  ])('con sesión, %s manda a la página inicial', (path, session) => {
    expect(resolveRedirect(path, session)).toBe('/');
  });

  it.each(['/ingresar', '/registro'])('sin sesión, %s pasa', (path) => {
    expect(resolveRedirect(path, noSession)).toBeNull();
  });

  const quizPath = '/juegos/5107682c-aed7-4480-9df6-c93a846d1546/quiz';

  it('sin sesión, el quiz de un juego manda a ingresar y recuerda adónde volver', () => {
    expect(resolveRedirect(quizPath, noSession)).toBe(
      `/ingresar?next=${encodeURIComponent(quizPath)}`,
    );
  });

  it.each([user, admin])('con sesión (%o), el quiz de un juego pasa', (session) => {
    expect(resolveRedirect(quizPath, session)).toBeNull();
  });

  it('una ruta que empieza igual pero no es de administración pasa', () => {
    expect(resolveRedirect('/administrar-cuenta', noSession)).toBeNull();
  });

  it.each([
    ['/', noSession],
    ['/', user],
    ['/juegos/5107682c-aed7-4480-9df6-c93a846d1546', noSession],
    ['/juegos/5107682c-aed7-4480-9df6-c93a846d1546', user],
  ])('el resto pasa, como el catálogo (%s)', (path, session) => {
    expect(resolveRedirect(path, session)).toBeNull();
  });
});
