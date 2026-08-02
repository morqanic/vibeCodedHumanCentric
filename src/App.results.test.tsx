import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import App from './App';

describe('results navigation', () => {
  it('shows a results link from the intro screen', () => {
    render(<App />);

    expect(screen.getByRole('button', { name: /view results/i })).toBeInTheDocument();
  });
});
