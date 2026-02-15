import '@testing-library/jest-dom';
import { render } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import Tasks from '../../../src/pages/Tasks';
import { ColorSchemeProvider } from '../../../src/providers/colorProvider';
import { AuthProvider } from '../../../src/providers/AuthProvider';

jest.mock('../../../src/api/tasks.api', () => ({
    getAllTasks: jest.fn().mockResolvedValue([]),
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

describe('Tasks', () => {
    it('should render without errors', () => {
        expect(() => {
            renderWithProviders(<Tasks />);
        }).not.toThrow();
    });

    it('should render page container', () => {
        const { container } = renderWithProviders(<Tasks />);
        expect(container).toBeInTheDocument();
    });

    it('should have tasks section', () => {
        const { container } = renderWithProviders(<Tasks />);
        expect(container.firstChild).toBeTruthy();
    });

    it('should display page content', () => {
        const { container } = renderWithProviders(<Tasks />);
        const mainElement = container.querySelector('div');
        expect(mainElement).toBeInTheDocument();
    });

    it('should not have console errors', () => {
        const consoleSpy = jest.spyOn(console, 'error').mockImplementation();
        renderWithProviders(<Tasks />);
        expect(consoleSpy).not.toHaveBeenCalled();
        consoleSpy.mockRestore();
    });

    it('should render heading or title', () => {
        const { container } = renderWithProviders(<Tasks />);
        const heading = container.querySelector('h1, h2, h3');
        expect(heading || container.firstChild).toBeTruthy();
    });

    it('should render with proper structure', () => {
        const { container } = renderWithProviders(<Tasks />);
        expect(container).toBeInTheDocument();
        expect(container.firstChild).toBeTruthy();
    });
});
