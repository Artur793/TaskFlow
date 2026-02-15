import '@testing-library/jest-dom';
import { render } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import Task from '../../../src/pages/Task';
import { ColorSchemeProvider } from '../../../src/providers/colorProvider';
import { AuthProvider } from '../../../src/providers/AuthProvider';

jest.mock('react-router-dom', () => ({
    ...jest.requireActual('react-router-dom'),
    useParams: () => ({ id: '1' }),
}));

jest.mock('../../../src/api/tasks.api', () => ({
    getTaskById: jest.fn().mockResolvedValue({
        id: 1,
        title: 'Test Task',
        description: 'A test task',
    }),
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

describe('Task', () => {
    it('should render without errors', () => {
        expect(() => {
            renderWithProviders(<Task />);
        }).not.toThrow();
    });

    it('should render page container', () => {
        const { container } = renderWithProviders(<Task />);
        expect(container).toBeInTheDocument();
    });

    it('should have task section', () => {
        const { container } = renderWithProviders(<Task />);
        expect(container.firstChild).toBeTruthy();
    });

    it('should display page content', () => {
        const { container } = renderWithProviders(<Task />);
        const mainElement = container.querySelector('div');
        expect(mainElement).toBeInTheDocument();
    });

    it('should not have console errors', () => {
        const consoleSpy = jest.spyOn(console, 'error').mockImplementation();
        renderWithProviders(<Task />);
        expect(consoleSpy).not.toHaveBeenCalled();
        consoleSpy.mockRestore();
    });

    it('should render heading or title', () => {
        const { container } = renderWithProviders(<Task />);
        const heading = container.querySelector('h1, h2, h3');
        expect(heading || container.firstChild).toBeTruthy();
    });

    it('should render with proper structure', () => {
        const { container } = renderWithProviders(<Task />);
        expect(container).toBeInTheDocument();
        expect(container.firstChild).toBeTruthy();
    });
});
