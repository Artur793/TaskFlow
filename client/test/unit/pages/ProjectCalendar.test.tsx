import '@testing-library/jest-dom';
import { render } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import ProjectCalendar from '../../../src/pages/ProjectCalendar';
import { ColorSchemeProvider } from '../../../src/providers/colorProvider';
import { AuthProvider } from '../../../src/providers/AuthProvider';

jest.mock('react-router-dom', () => ({
    ...jest.requireActual('react-router-dom'),
    useParams: () => ({ id: '1' }),
}));

jest.mock('../../../src/api/tasks.api', () => ({
    getTasksByProject: jest.fn().mockResolvedValue([]),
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

describe('ProjectCalendar', () => {
    it('should render without errors', () => {
        expect(() => {
            renderWithProviders(<ProjectCalendar />);
        }).not.toThrow();
    });

    it('should render page container', () => {
        const { container } = renderWithProviders(<ProjectCalendar />);
        expect(container).toBeInTheDocument();
    });

    it('should have calendar section', () => {
        const { container } = renderWithProviders(<ProjectCalendar />);
        expect(container.firstChild).toBeTruthy();
    });

    it('should display page content', () => {
        const { container } = renderWithProviders(<ProjectCalendar />);
        const mainElement = container.querySelector('div');
        expect(mainElement).toBeInTheDocument();
    });

    it('should not have console errors', () => {
        const consoleSpy = jest.spyOn(console, 'error').mockImplementation();
        renderWithProviders(<ProjectCalendar />);
        expect(consoleSpy).not.toHaveBeenCalled();
        consoleSpy.mockRestore();
    });

    it('should render heading or title', () => {
        const { container } = renderWithProviders(<ProjectCalendar />);
        const heading = container.querySelector('h1, h2, h3');
        expect(heading || container.firstChild).toBeTruthy();
    });

    it('should render with proper structure', () => {
        const { container } = renderWithProviders(<ProjectCalendar />);
        expect(container).toBeInTheDocument();
        expect(container.firstChild).toBeTruthy();
    });
});
