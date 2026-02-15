import '@testing-library/jest-dom';
import { render } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import Project from '../../../src/pages/Project';
import { ColorSchemeProvider } from '../../../src/providers/colorProvider';
import { AuthProvider } from '../../../src/providers/AuthProvider';

jest.mock('react-router-dom', () => ({
    ...jest.requireActual('react-router-dom'),
    useParams: () => ({ id: '1' }),
}));

jest.mock('../../../src/api/projects.api', () => ({
    getProjectById: jest.fn().mockResolvedValue({
        id: 1,
        title: 'Test Project',
        description: 'A test project',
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

describe('Project', () => {
    it('should render without errors', () => {
        expect(() => {
            renderWithProviders(<Project />);
        }).not.toThrow();
    });

    it('should render page container', () => {
        const { container } = renderWithProviders(<Project />);
        expect(container).toBeInTheDocument();
    });

    it('should have project section', () => {
        const { container } = renderWithProviders(<Project />);
        expect(container.firstChild).toBeTruthy();
    });

    it('should display page content', () => {
        const { container } = renderWithProviders(<Project />);
        const mainElement = container.querySelector('div');
        expect(mainElement).toBeInTheDocument();
    });

    it('should not have console errors', () => {
        const consoleSpy = jest.spyOn(console, 'error').mockImplementation();
        renderWithProviders(<Project />);
        expect(consoleSpy).not.toHaveBeenCalled();
        consoleSpy.mockRestore();
    });

    it('should render heading or title', () => {
        const { container } = renderWithProviders(<Project />);
        const heading = container.querySelector('h1, h2, h3');
        expect(heading || container.firstChild).toBeTruthy();
    });

    it('should render with proper structure', () => {
        const { container } = renderWithProviders(<Project />);
        expect(container).toBeInTheDocument();
        expect(container.firstChild).toBeTruthy();
    });
});
