import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import App from './App';

describe('App', () => {
  it('shows the intro screen before the quiz begins', () => {
    render(<App />);

    expect(screen.getByText(/human centric quiz/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /start quiz/i })).toBeInTheDocument();
  });

  it('reduces the balance when the user accepts a prompt', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: /start quiz/i }));
    fireEvent.click(screen.getByRole('button', { name: /yes/i }));

    expect(screen.getByText(/balance: \$49/i)).toBeInTheDocument();
  });
});
