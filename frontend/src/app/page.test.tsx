import { render, screen } from '@testing-library/react';
import Home from './page';

describe('Página inicial', () => {
  it('muestra el nombre del proyecto como título principal', () => {
    render(<Home />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Puntajes con criterio' }),
    ).toBeInTheDocument();
  });
});
