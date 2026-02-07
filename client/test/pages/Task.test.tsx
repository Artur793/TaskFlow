import { render, screen } from '@testing-library/react';
import TaskPage from '../../src/pages/Task';
import '@testing-library/jest-dom';
import { AuthProvider } from '../../src/providers/AuthProvider';
import { ColorContext, defaultScheme } from '../../src/providers/colorContext';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

function Wrapper({ children }: { children: React.ReactNode }) {
  return (
    <MemoryRouter initialEntries={["/task/1"]}>
      <AuthProvider>
        <ColorContext.Provider value={defaultScheme}>
          <Routes>
            <Route path="/task/:id" element={children} />
          </Routes>
        </ColorContext.Provider>
      </AuthProvider>
    </MemoryRouter>
  );
}

describe('TaskPage', () => {
  it('renders task page', () => {
    render(<TaskPage />, { wrapper: Wrapper });
    expect(screen.getByText(/task|aufgabe/i)).toBeInTheDocument();
  });
});
