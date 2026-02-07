jest.mock('@fullcalendar/react', () => () => <div>FullCalendar</div>);
import { render, screen } from '@testing-library/react';
import ProjectCalendarPage from '../../src/pages/ProjectCalendar';
import '@testing-library/jest-dom';
import { AuthProvider } from '../../src/providers/AuthProvider';
import { ColorContext, defaultScheme } from '../../src/providers/colorContext';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

function Wrapper({ children }: { children: React.ReactNode }) {
  return (
    <MemoryRouter initialEntries={["/project/1/calendar"]}>
      <AuthProvider>
        <ColorContext.Provider value={defaultScheme}>
          <Routes>
            <Route path="/project/:id/calendar" element={children} />
          </Routes>
        </ColorContext.Provider>
      </AuthProvider>
    </MemoryRouter>
  );
}

describe.skip('ProjectCalendarPage', () => {
  it('renders project calendar page', () => {
    render(<ProjectCalendarPage />, { wrapper: Wrapper });
    expect(screen.getByText(/calendar|kalender|FullCalendar/i)).toBeInTheDocument();
  });
});
