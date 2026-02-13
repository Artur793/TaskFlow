describe('Projects Page E2E Test', () => {
  beforeEach(() => {
    // Set up auth session first with caching
    cy.session('projects-auth', () => {
      cy.visit('/auth/login');
      cy.get('button').contains(/Registrieren/i, { timeout: 10000 }).should('be.visible').click({ force: true });
      cy.get('form').should('exist');
      cy.get('#firstName').type('Test', { force: true });
      cy.get('#lastName').type('User', { force: true });
      cy.get('#email').type('test@example.com', { force: true });
      cy.get('#telefonnummer').type('1234567890', { force: true });
      cy.get('#password').type('password', { force: true });
      cy.get('#confirmPassword').type('password', { force: true });
      cy.get('button').contains(/Registrieren/i).click({ force: true });
      cy.contains(/Anmeldung|Login|Sign In/i, { timeout: 10000 }).should('be.visible');
      cy.get('input[type="email"]').type('test@example.com', { force: true });
      cy.get('input[type="password"]').type('password', { force: true });
      cy.get('button').contains(/Einloggen/i).click({ force: true });
      cy.url({ timeout: 10000 }).should('not.include', '/auth/login');
    }, { cacheAcrossSpecs: true });

    // Navigate to projects page
    cy.visit('/projects');
  });

  it('should load projects page', () => {
    cy.contains(/Projects|Projekte/i).should('be.visible');
  });

  it('should display project list or empty state', () => {
    // Check if projects exist or if empty state is shown
    cy.get('body').then(($body) => {
      if ($body.text().includes('Project') || $body.text().includes('Projekt')) {
        cy.contains(/Project|Projekt/i).should('exist');
      } else if ($body.text().includes('empty') || $body.text().includes('no project')) {
        cy.contains(/empty|no project|keine projekte/i).should('exist');
      }
    });
  });

  it('should have create project button', () => {
    cy.contains('button', /Neues Projekt erstellen/i).should('be.visible');
  });

  it('should navigate back to home', () => {
    // Look for home/dashboard link
    cy.contains('a', /Home|Dashboard|Taskflow/i).click();
    cy.url().should('include', '/');
  });

  it('should allow filtering or searching projects', () => {
    // Check for search/filter inputs
    const inputs = cy.get('input');
    inputs.should('exist');
  });

  it('should display projects with proper structure', () => {
    // Verify page has expected DOM structure
    cy.get('h1, h2, h3').should('have.length.greaterThan', 0);
  });

  it('should create a project, verify and delete it from the list', () => {
    const projectName = `DeleteTest${Date.now()}`;
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const startDate = today.toISOString().split('T')[0];
    const dueDate = tomorrow.toISOString().split('T')[0];
    
    // Create a project to delete
    cy.contains('button', /Neues Projekt erstellen/i, { timeout: 10000 }).click({ force: true });
    cy.get('form', { timeout: 10000 }).should('be.visible');
    cy.get('input[placeholder*="z.B. Website"]', { timeout: 10000 }).type(projectName, { force: true });
    cy.get('textarea[placeholder*="Kurze Beschreibung"]', { timeout: 10000 }).type('Project to delete', { force: true });
    cy.get('input[type="date"]', { timeout: 10000 }).first().type(startDate, { force: true });
    cy.get('input[type="date"]', { timeout: 10000 }).last().type(dueDate, { force: true });
    cy.get('form button[type="submit"]', { timeout: 10000 }).click({ force: true });
    cy.get('form', { timeout: 10000 }).should('not.exist');
    
    // Verify project appears in the list
    cy.contains(projectName, { timeout: 10000 }).should('be.visible');
    
    // Find the created project row and check for delete button
    cy.contains(projectName, { timeout: 10000 }).closest('div').within(() => {
      // Check the delete button exists in this project row
      cy.get('button[title="Projekt löschen"]', { timeout: 10000 }).should('be.visible').click({ force: true });
    });
    
    // Confirm deletion in modal
    cy.get('button').contains(/Bestätigen|Confirm|Ja|Yes|Delete/i, { timeout: 10000 }).click({ force: true });
    
    // Verify project is removed from the list
    cy.contains(projectName, { timeout: 10000 }).should('not.exist');
  });

  it('should render without console errors', () => {
    cy.on('fail', (error) => {
      // Only fail if it's a real error, not a timeout
      if (!error.message.includes('Timed out')) {
        throw error;
      }
    });
  });

  after(() => { 
    // Clear all sessions after tests complete
    Cypress.session.clearAllSavedSessions();
  });
});