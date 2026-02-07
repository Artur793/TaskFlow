import { render, screen } from '@testing-library/react';
import ProjectPage from '../../src/pages/Project';
import '@testing-library/jest-dom';
import { AuthProvider } from '../../src/providers/AuthProvider';
import { ColorContext, defaultScheme } from '../../src/providers/colorContext';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

function Wrapper({ children }: { children: React.ReactNode }) {
  return (
    <MemoryRouter initialEntries={["/project/1"]}>
      <AuthProvider>
        <ColorContext.Provider value={defaultScheme}>
          <Routes>
            <Route path="/project/:id" element={children} />
          </Routes>
        </ColorContext.Provider>
      </AuthProvider>
    </MemoryRouter>
  );
}

// Patch ProjectMember mock for ProjectPage
jest.mock('../../src/api/projectMembers.api', () => ({
  getProjectMembers: jest.fn(() => [
    {
      userId: 1,
      firstName: 'Test',
      lastName: 'User',
      phoneNumber: '123456789',
      email: 'test@example.com',
      imageUrl: 'https://example.com/avatar.png',
    },
  ]),
  checkProjectMembership: jest.fn(() => ({ isMember: true, member: { userId: 1 } })),
  addProjectMember: jest.fn(() => {}),
  removeProjectMember: jest.fn(() => {}),
}));

describe('ProjectPage', () => {
  it('renders project page', () => {
    // Patch: If any mock project data is used, ensure userId is present
    // (If you add a mockProject, ensure userId is included for all users)
    render(<ProjectPage />, { wrapper: Wrapper });
    expect(screen.getByText(/projekt|project/i)).toBeInTheDocument();
  });
});
