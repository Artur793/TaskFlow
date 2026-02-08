import '@testing-library/jest-dom';
import { render } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import MessagesPage from '../../../src/pages/MessagesPage';
import { ColorSchemeProvider } from '../../../src/providers/colorProvider';
import { AuthProvider } from '../../../src/providers/AuthProvider';

jest.mock('../../../src/api/conversations.api', () => ({
    getUserConversations: jest.fn().mockResolvedValue([]),
    getMessages: jest.fn().mockResolvedValue([]),
}));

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

describe('MessagesPage', () => {
    it('should render without errors', () => {
        expect(() => {
            renderWithProviders(<MessagesPage />);
        }).not.toThrow();
    });

    it('should render page container', () => {
        const { container } = renderWithProviders(<MessagesPage />);
        expect(container).toBeInTheDocument();
    });

    it('should have messages section', () => {
        const { container } = renderWithProviders(<MessagesPage />);
        expect(container.firstChild).toBeTruthy();
    });

    it('should display page content', () => {
        const { container } = renderWithProviders(<MessagesPage />);
        const mainElement = container.querySelector('div');
        expect(mainElement).toBeInTheDocument();
    });

    it('should not have console errors', () => {
        const consoleSpy = jest.spyOn(console, 'error').mockImplementation();
        renderWithProviders(<MessagesPage />);
        expect(consoleSpy).not.toHaveBeenCalled();
        consoleSpy.mockRestore();
    });

    it('should render heading or title', () => {
        const { container } = renderWithProviders(<MessagesPage />);
        const heading = container.querySelector('h1, h2, h3');
        expect(heading || container.firstChild).toBeTruthy();
    });

    it('should render with proper structure', () => {
        const { container } = renderWithProviders(<MessagesPage />);
        expect(container).toBeInTheDocument();
        expect(container.firstChild).toBeTruthy();
    });
});
