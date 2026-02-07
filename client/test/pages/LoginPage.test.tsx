import { render, screen } from '@testing-library/react';
import LoginPage from '../../src/pages/LoginPage';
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

describe('LoginPage', () => {
  it('renders login form', () => {
    render(<LoginPage />, { wrapper: Wrapper });
    expect(screen.getByText('Anmeldung')).toBeInTheDocument();
  });
});
