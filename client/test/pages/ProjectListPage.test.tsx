import { render, screen } from '@testing-library/react';
import Projects from '../../src/pages/ProjectListPage';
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

describe('ProjectListPage', () => {
  it('renders project list page', () => {
    render(<Projects />, { wrapper: Wrapper });
    expect(screen.getByText('Projekte')).toBeInTheDocument();
  });
});
