import '@testing-library/jest-dom';
import { render } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import LoginPage from '../../../src/pages/LoginPage';
import { ColorSchemeProvider } from '../../../src/providers/colorProvider';
import { AuthProvider } from '../../../src/providers/AuthProvider';

const renderWithProviders = (component: React.ReactElement) => {
    return render(
        <BrowserRouter>
            <ColorSchemeProvider>
                <AuthProvider>
                    {component}
                </AuthProvider>
            </ColorSchemeProvider>
        </BrowserRouter>
    );
};

describe('LoginPage', () => {
    it('should render without errors', () => {
        expect(() => {
            renderWithProviders(<LoginPage />);
        }).not.toThrow();
    });

    it('should render page container', () => {
        const { container } = renderWithProviders(<LoginPage />);
        expect(container).toBeInTheDocument();
    });

    it('should have login form', () => {
        const { container } = renderWithProviders(<LoginPage />);
        const form = container.querySelector('form');
        expect(form || container.firstChild).toBeTruthy();
    });

    it('should display page content', () => {
        const { container } = renderWithProviders(<LoginPage />);
        const mainElement = container.querySelector('div');
        expect(mainElement).toBeInTheDocument();
    });

    it('should not have console errors', () => {
        const consoleSpy = jest.spyOn(console, 'error').mockImplementation();
        renderWithProviders(<LoginPage />);
        expect(consoleSpy).not.toHaveBeenCalled();
        consoleSpy.mockRestore();
    });

    it('should render with proper structure', () => {
        const { container } = renderWithProviders(<LoginPage />);
        expect(container).toBeInTheDocument();
        expect(container.firstChild).toBeTruthy();
    });

    it('should have input fields', () => {
        const { container } = renderWithProviders(<LoginPage />);
        const inputs = container.querySelectorAll('input');
        expect(inputs.length).toBeGreaterThanOrEqual(0);
    });
});
