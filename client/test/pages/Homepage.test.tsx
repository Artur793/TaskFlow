import { render, screen } from '@testing-library/react';
import Homepage from '../../src/pages/Homepage';
import '@testing-library/jest-dom';
import { AuthProvider } from '../../src/providers/AuthProvider';
import { ColorContext, defaultScheme } from '../../src/providers/colorContext';
import { MemoryRouter } from 'react-router-dom';

function Wrapper({ children }: { children: React.ReactNode }) {
  return (
    <MemoryRouter>
      <AuthProvider>
        <ColorContext.Provider value={defaultScheme}>{children}</ColorContext.Provider>
      </AuthProvider>
    </MemoryRouter>
  );
}

describe('Homepage', () => {
  it('renders homepage welcome', () => {
    render(<Homepage />, { wrapper: Wrapper });
    expect(screen.getByText('Willkommen bei Taskflow')).toBeInTheDocument();
  });
});
