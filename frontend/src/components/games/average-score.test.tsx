import { render, screen } from '@testing-library/react';
import { AverageScore } from './average-score';

describe('AverageScore', () => {
  it('muestra el promedio redondeado y la cantidad de calificaciones', () => {
    render(<AverageScore score={72.33} count={3} />);

    expect(screen.getByText('72 / 100 · 3 calificaciones')).toBeInTheDocument();
  });

  it('con una sola calificación usa el singular', () => {
    render(<AverageScore score={64} count={1} />);

    expect(screen.getByText('64 / 100 · 1 calificación')).toBeInTheDocument();
  });

  it('redondea al entero más cercano', () => {
    render(<AverageScore score={80.6} count={5} />);

    expect(screen.getByText('81 / 100 · 5 calificaciones')).toBeInTheDocument();
  });

  it('sin calificaciones lo avisa', () => {
    render(<AverageScore score={null} count={0} />);

    expect(screen.getByText('Sin calificaciones todavía')).toBeInTheDocument();
  });
});
