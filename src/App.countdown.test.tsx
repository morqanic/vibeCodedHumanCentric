import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import App from './App';

describe('quiz controls', () => {
  it('shows the starting balance and countdown on the intro screen', () => {
    render(<App />);

    expect(screen.getByText(/starting balance/i)).toBeInTheDocument();
    expect(screen.getAllByText(/\$50/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/time to reply/i)).toBeInTheDocument();
  });
});
