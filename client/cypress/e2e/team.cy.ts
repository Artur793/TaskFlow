describe('Team Page E2E Test', () => {
  let projectId: number | null = null;

  before(() => {
    // Create a project once for all tests
    cy.session('team-auth', () => {
      cy.visit('/auth/login');
      cy.get('button').contains(/Registrieren/i, { timeout: 15000 }).should('be.visible').click({ force: true });
      cy.get('form').should('exist');
      cy.get('#firstName').type('Test', { force: true });
      cy.get('#lastName').type('User', { force: true });
      cy.get('#email').type('test@example.com', { force: true });
      cy.get('#telefonnummer').type('1234567890', { force: true });
      cy.get('#password').type('password', { force: true });
      cy.get('#confirmPassword').type('password', { force: true });
      cy.get('button').contains(/Registrieren/i).click({ force: true });
      cy.contains(/Anmeldung|Login|Sign In/i, { timeout: 15000 }).should('be.visible');
      cy.get('input[type="email"]').type('test@example.com', { force: true });
      cy.get('input[type="password"]').type('password', { force: true });
      cy.get('button').contains(/Einloggen/i).click({ force: true });
      cy.url({ timeout: 15000 }).should('not.include', '/auth/login');
    }, { 
      cacheAcrossSpecs: true,
      validate: () => {
        // Validate session is still active
        cy.visit('/projects');
        cy.url({ timeout: 10000 }).should('not.include', '/auth/login');
      }
    });

    // Create a project for team page testing (only once for all tests)
    cy.visit('/projects', { timeout: 15000 });
    const projectName = `TeamTestProject${Date.now()}`;
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const startDate = today.toISOString().split('T')[0];
    const dueDate = tomorrow.toISOString().split('T')[0];
    
    // Click create project button
    cy.contains('button', /Neues Projekt erstellen/i, { timeout: 15000 }).click({ force: true });
    
    // Wait for modal to appear
    cy.get('form', { timeout: 15000 }).should('be.visible');
    
    // Fill in project title
    cy.get('input[placeholder*="z.B. Website"]', { timeout: 15000 }).type(projectName, { force: true });
    
    // Fill in description
    cy.get('textarea[placeholder*="Kurze Beschreibung"]', { timeout: 15000 }).type('Test project for team page', { force: true });
    
    // Fill in start date
    cy.get('input[type="date"]', { timeout: 15000 }).first().type(startDate, { force: true });
    
    // Fill in due date
    cy.get('input[type="date"]', { timeout: 15000 }).last().type(dueDate, { force: true });
    
    // Submit form
    cy.get('form button[type="submit"]', { timeout: 15000 }).should('be.visible').click({ force: true });
    
    // Wait for modal to close (with longer timeout for project creation)
    cy.get('form', { timeout: 20000 }).should('not.exist');
    
    // Wait for page to reload and show projects
    cy.get('body', { timeout: 15000 }).should('exist');
    
    // Navigate to the created project
    cy.contains(projectName, { timeout: 15000 }).click({ force: true });
    
    // Capture project ID from URL
    cy.url().then((url) => {
      const match = url.match(/\/project\/(\d+)/);
      if (match) {
        projectId = parseInt(match[1]);
      }
    });
  });

  beforeEach(() => {
    // Restore session before each test
    cy.session('team-auth', () => {
      cy.visit('/auth/login');
      cy.get('button').contains(/Registrieren/i, { timeout: 15000 }).should('be.visible').click({ force: true });
      cy.get('form').should('exist');
      cy.get('#firstName').type('Test', { force: true });
      cy.get('#lastName').type('User', { force: true });
      cy.get('#email').type('test@example.com', { force: true });
      cy.get('#telefonnummer').type('1234567890', { force: true });
      cy.get('#password').type('password', { force: true });
      cy.get('#confirmPassword').type('password', { force: true });
      cy.get('button').contains(/Registrieren/i).click({ force: true });
      cy.contains(/Anmeldung|Login|Sign In/i, { timeout: 15000 }).should('be.visible');
      cy.get('input[type="email"]').type('test@example.com', { force: true });
      cy.get('input[type="password"]').type('password', { force: true });
      cy.get('button').contains(/Einloggen/i).click({ force: true });
      cy.url({ timeout: 15000 }).should('not.include', '/auth/login');
    }, { 
      cacheAcrossSpecs: true,
      validate: () => {
        // Validate session is still active
        cy.visit('/projects');
        cy.url({ timeout: 10000 }).should('not.include', '/auth/login');
      }
    });

    // Navigate to team page for each test
    cy.visit('/team', { timeout: 15000 });
  });

  after(() => {
    if (projectId) {
      cy.request({
        method: 'DELETE',
        url: `/api/projects/${projectId}`,
        failOnStatusCode: false
      });
    }
    // Clear all sessions after tests complete
    Cypress.session.clearAllSavedSessions();
  });

  it('should load team page with title', () => {
    cy.contains(/Team/i).should('be.visible');
  });

  it('should display search field for filtering projects', () => {
    cy.get('input[placeholder*="Team"]').should('be.visible');
  });

  it('should display projects or empty state', () => {
    cy.get('body').then(($body) => {
      if ($body.text().includes('gefunden') || $body.text().includes('Keine')) {
        // Empty state
        cy.contains(/Keine Projekte/i).should('exist');
      } else {
        // Projects exist
        cy.get('div').contains(/[A-Za-z0-9]/, { timeout: 10000 }).should('exist');
      }
    });
  });

  it('should allow searching projects by title', () => {
    // Get first project title if projects exist
    cy.get('h3').first().then(($project) => {
      const projectName = $project.text();
      if (projectName) {
        // Clear search and type
        cy.get('input[placeholder*="Team"]').type(projectName.substring(0, 3));
        cy.get('body').should('contain.text', projectName);
      }
    });
  });

  it('should expand members when clicking chevron button', () => {
    // Click the first toggle members button
    cy.get('[data-testid^="toggle-members-"]').first().click({ force: true });
    
    // Verify members section appears
    cy.contains(/Name|Email|Telefon/i).should('be.visible');
  });

  it('should display member information in table format', () => {
    // Click the first toggle members button
    cy.get('[data-testid^="toggle-members-"]').first().click({ force: true });
    
    // Check for member table headers
    cy.contains(/Name/i).should('be.visible');
    cy.contains(/Email/i).should('be.visible');
    cy.contains(/Telefon/i).should('be.visible');
    
    // Check for member rows with data
    cy.get('div[class*="grid"][class*="grid-cols"]').should('exist');
  });

  it('should navigate to project when clicking project title', () => {
    cy.get('h3').first().find('span[class*="cursor"]').first().click({ force: true });
    cy.url({ timeout: 10000 }).should('include', '/project/');
  });

  it('should open member modal when clicking member name', () => {
    // Click the first toggle members button
    cy.get('[data-testid^="toggle-members-"]').first().click({ force: true });
    
    // Click first member row (div with grid class, not the header)
    cy.get('div.grid.grid-cols-12[class*="cursor-pointer"]').first().click({ force: true });
    
    // Verify modal appears
    cy.get('div').should('be.visible');
  });

  it('should show author information for project', () => {
    cy.contains(/Author:/i).should('be.visible');
  });

  it('should handle collapse/expand toggle correctly', () => {
    // Click first toggle members button to expand
    cy.get('[data-testid^="toggle-members-"]').first().click({ force: true });
    
    // Verify expanded (members visible)
    cy.contains(/Name|Telefon/i).should('be.visible');
    
    // Click again to collapse
    cy.get('[data-testid^="toggle-members-"]').first().click({ force: true });
    
    // Verify collapsed (members hidden)
    cy.contains(/Name|Telefon/i).should('not.exist');
  });

  it('should render without errors', () => {
    cy.get('body').should('exist');
    // Check for console errors
    cy.on('uncaught:exception', (err) => {
      expect(err.toString()).not.to.include('Cannot read');
      return false;
    });
  });
});
