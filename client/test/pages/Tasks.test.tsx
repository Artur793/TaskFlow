import { render, screen } from '@testing-library/react';
import Tasks from '../../src/pages/Tasks';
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

describe('Tasks', () => {
  it('renders tasks page', () => {
    render(<Tasks />, { wrapper: Wrapper });
    expect(screen.getByText('Meine Aufgaben')).toBeInTheDocument();
  });
});
