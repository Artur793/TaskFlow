import { render, screen } from '@testing-library/react';
import Team from '../../src/pages/Team';
import '@testing-library/jest-dom';
import { AuthProvider } from '../../src/providers/AuthProvider';
import { ColorContext, defaultScheme } from '../../src/providers/colorContext';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

function Wrapper({ children }: { children: React.ReactNode }) {
  return (
    <MemoryRouter initialEntries={["/team"]}>
      <AuthProvider>
        <ColorContext.Provider value={defaultScheme}>
          <Routes>
            <Route path="/team" element={children} />
          </Routes>
        </ColorContext.Provider>
      </AuthProvider>
    </MemoryRouter>
  );
}

describe('Team', () => {
  it('renders team page', () => {
    render(<Team />, { wrapper: Wrapper });
    expect(screen.getByText(/team/i)).toBeInTheDocument();
  });
});
