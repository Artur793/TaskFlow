import { render, screen } from '@testing-library/react';
import ProfilePage from '../../src/pages/ProfilePage';
import '@testing-library/jest-dom';
import { AuthProvider } from '../../src/providers/AuthProvider';
import { AuthContext } from '../../src/providers/authContext';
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

describe('ProfilePage', () => {
  it('renders profile page', () => {
    // Provide a mock user and accessToken in AuthContext
    const mockUser = {
      id: 1,
      firstName: 'Test',
      lastName: 'User',
      email: 'test@example.com',
      phoneNumber: '+49123456789',
      imageUrl: '',
    };
    const mockAuthContext = {
      user: mockUser,
      accessToken: 'mock-token',
      actions: { updateUserInContext: jest.fn() },
    };
    render(
      <AuthContext.Provider value={mockAuthContext as any}>
        <ProfilePage />
      </AuthContext.Provider>,
      { wrapper: Wrapper }
    );
    expect(screen.getByText('Profil')).toBeInTheDocument();
    expect(screen.getByText('E-Mail')).toBeInTheDocument();
    expect(screen.getByText('Vorname')).toBeInTheDocument();
  });
});
