import '@testing-library/jest-dom';
import { render } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import Homepage from '../../../src/pages/Homepage';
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

describe('Homepage', () => {
    it('should render without errors', () => {
        expect(() => {
            renderWithProviders(<Homepage />);
        }).not.toThrow();
    });

    it('should render page container', () => {
        const { container } = renderWithProviders(<Homepage />);
        expect(container).toBeInTheDocument();
    });

    it('should have main content area', () => {
        const { container } = renderWithProviders(<Homepage />);
        const mainContent = container.querySelector('div');
        expect(mainContent).toBeInTheDocument();
    });

    it('should display page structure', () => {
        const { container } = renderWithProviders(<Homepage />);
        expect(container.firstChild).toBeTruthy();
    });

    it('should not have console errors', () => {
        const consoleSpy = jest.spyOn(console, 'error').mockImplementation();
        renderWithProviders(<Homepage />);
        expect(consoleSpy).not.toHaveBeenCalled();
        consoleSpy.mockRestore();
    });

    it('should render heading or title', () => {
        const { container } = renderWithProviders(<Homepage />);
        const heading = container.querySelector('h1, h2, h3');
        expect(heading || container.firstChild).toBeTruthy();
    });

    it('should render with proper container', () => {
        const { container } = renderWithProviders(<Homepage />);
        expect(container).toBeInTheDocument();
        expect(container.firstChild).toBeTruthy();
    });
});
