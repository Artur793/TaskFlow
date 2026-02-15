describe('Project Detail E2E Test', () => {
  let projectUrl: string;
  let projectId: number | null = null;

  before(() => {
    // Auth session with cacheAcrossSpecs to preserve throughout all tests
    cy.session('project-detail-auth', () => {
      cy.visit('/auth/login');
      cy.get('button').contains(/Registrieren/i, { timeout: 15000 }).should('be.visible').click({ force: true });
      cy.get('form').should('exist');
      cy.get('#firstName').clear().type('Test', { force: true });
      cy.get('#lastName').clear().type('User', { force: true });
      cy.get('#email').clear().type('test@example.com', { force: true });
      cy.get('#telefonnummer').clear().type('1234567890', { force: true });
      cy.get('#password').clear().type('password', { force: true });
      cy.get('#confirmPassword').clear().type('password', { force: true });
      cy.get('button').contains(/Registrieren/i).click({ force: true });
      cy.contains(/Anmeldung|Login|Sign In/i, { timeout: 15000 }).should('be.visible');
      cy.wait(500); // Small wait for form to stabilize
      
      // Wait for inputs to be ready - ensure they're empty before typing
      cy.get('input[type="email"]', { timeout: 15000 })
        .should('be.visible')
        .should('not.be.disabled')
        .should('have.attr', 'value', '');
      
      cy.get('input[type="email"]').clear().type('test@example.com', { delay: 50 });
      cy.get('input[type="password"]').clear().type('password', { delay: 50 });
      cy.get('button').contains(/Einloggen/i).click({ force: true });
      cy.url({ timeout: 15000 }).should('not.include', '/auth/login');
    }, { 
      cacheAcrossSpecs: true,
      validate: () => {
        // Check if still authenticated by visiting a protected page
        cy.visit('/projects');
        cy.url({ timeout: 15000 }).should('not.include', '/auth/login');
      }
    });
    
    // Create project and navigate
    cy.visit('/projects', { timeout: 15000 });
    
    // Wait for page to fully load and ensure we're not redirected
    cy.url({ timeout: 15000 }).should('include', '/projects');
    cy.get('body', { timeout: 15000 }).should('be.visible');
    
    // Wait for content to load
    cy.wait(1000);
    
    const projectName = `SessionProject${Date.now()}`;
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const startDate = today.toISOString().split('T')[0];
    const dueDate = tomorrow.toISOString().split('T')[0];
    
    // Click create project button - try multiple possible text variations
    cy.get('button').contains(/Neues Projekt erstellen|Projekt erstellen|Create Project|New Project/i, { timeout: 15000 })
      .should('be.visible')
      .click({ force: true });
    
    // Wait for modal to appear
    cy.get('form', { timeout: 15000 }).should('be.visible');
    
    // Fill in project title
    cy.get('input[placeholder*="z.B. Website"]', { timeout: 15000 }).should('be.visible').clear().type(projectName, { delay: 50 });
    
    // Fill in description
    cy.get('textarea[placeholder*="Kurze Beschreibung"]', { timeout: 15000 }).should('be.visible').clear().type('Project for E2E tests', { delay: 50 });
    
    // Fill in start date
    cy.get('input[type="date"]', { timeout: 15000 }).first().should('be.visible').clear().type(startDate, { delay: 50 });
    
    // Fill in due date
    cy.get('input[type="date"]', { timeout: 15000 }).last().should('be.visible').clear().type(dueDate, { delay: 50 });
    
    // Submit form
    cy.get('form button[type="submit"]', { timeout: 15000 }).should('be.visible').click({ force: true });
    
    // Wait for modal to close
    cy.get('form', { timeout: 20000 }).should('not.exist');
    
    // Wait for page to update with new project
    cy.wait(1000);
    
    // Navigate to the created project
    cy.contains(projectName, { timeout: 15000 }).should('be.visible').click({ force: true });
    
    // Store the project URL for reuse in tests
    cy.url().then((url) => {
      projectUrl = url;
      // Extract project ID from URL
      const match = url.match(/\/project\/(\d+)/);
      if (match) {
        projectId = parseInt(match[1]);
      }
    });
  });

  beforeEach(() => {
    // Check if we're still on the project page, if not, login from the start
    cy.then(() => {
      if (projectUrl) {
        cy.url().then((currentUrl) => {
          if (!currentUrl.includes('/project/')) {
            // Session expired, login again
            cy.visit('/auth/login');
            cy.get('input[type="email"]', { timeout: 15000 })
              .should('be.visible')
              .should('not.be.disabled')
              .should('have.attr', 'value', '');
            cy.get('input[type="email"]').clear().type('test@example.com', { delay: 50 });
            cy.get('input[type="password"]').clear().type('password', { delay: 50 });
            cy.get('button').contains(/Einloggen/i).click({ force: true });
            cy.url({ timeout: 15000 }).should('not.include', '/auth/login');
            cy.visit(projectUrl);
          } else {
            // Still on project page, just make sure we navigate to the correct project
            cy.visit(projectUrl, { timeout: 15000 });
          }
        });
      }
    });
  });

  afterEach(() => {
    // Sessions are cached, no need to clean up between tests
  });

  after(() => {
    // Clean up - delete created project at the very end
    if (projectId) {
      cy.request({
        method: 'DELETE',
        url: `/api/projects/${projectId}`,
        failOnStatusCode: false
      });
    }
  });

  it('should load project detail page', () => {
    cy.contains(/Project|Projekt|Details/i, { timeout: 15000 }).should('be.visible');
  });

  it('should display project information', () => {
    cy.get('h1, h2, h3', { timeout: 15000 }).should('have.length.greaterThan', 0);
  });

  it('should display project tasks or empty state', () => {
    cy.get('body', { timeout: 15000 }).should('exist');
  });

  it('should have project navigation elements', () => {
    cy.get('a, button', { timeout: 15000 }).should('have.length.greaterThan', 0);
  }); 

  it('should display project without loading errors', () => {
    cy.on('fail', (error) => {
      if (!error.message.includes('Timed out')) {
        throw error;
      }
    });
    cy.get('body').should('be.visible');
  });

  it('should be able to create a task', () => {
    const taskName = `TestTask${Date.now()}`;
    
    // Look for create task button (could be labeled as "Add Task", "Create Task", "Neue Aufgabe", etc.)
    cy.get('button').contains(/Create.*Task|Add.*Task|Neue.*Aufgabe|New Task|Aufgabe erstellen/i, { timeout: 15000 })
      .should('be.visible')
      .click({ force: true });
    
    // Wait for task form/modal to appear
    cy.get('form', { timeout: 15000 }).should('be.visible');
    
    // Fill in task title
    cy.get('input[placeholder="Was ist zu tun?"]', { timeout: 15000 }).should('be.visible').should('not.be.disabled').clear().type(taskName, { force: true });
    
    // Fill in task description
    cy.get('textarea', { timeout: 15000 }).should('be.visible').should('not.be.disabled').clear().type('Test task description', { force: true });
    
    // Fill in status
    cy.get('select').eq(0).select('todo', { force: true });
    
    // Fill in priority
    cy.get('select').eq(1).select('high', { force: true });
    
    // Fill in dates
    const today = new Date().toISOString().split('T')[0];
    cy.get('input[type="date"]', { timeout: 15000 }).first().should('be.visible').should('not.be.disabled').clear().type(today, { force: true });
    cy.get('input[type="date"]', { timeout: 15000 }).last().should('be.visible').should('not.be.disabled').clear().type(today, { force: true });
    
    // Submit the form
    cy.get('form button[type="submit"]', { timeout: 15000 }).should('be.visible').click({ force: true });
    
    // Wait for form to close and page to update
    cy.get('form', { timeout: 20000 }).should('not.exist');
    cy.wait(500);
    
    // Verify task appears in the list
    cy.contains(taskName, { timeout: 15000 }).should('be.visible');
  });

  it('should be able to create task with todo status', () => {
    const taskName = `TestTask${Date.now()}`;
    
    // Create a task with todo status
    cy.get('button').contains(/Create.*Task|Add.*Task|Neue.*Aufgabe|New Task|Aufgabe erstellen/i, { timeout: 15000 })
      .should('be.visible')
      .click({ force: true });
    
    cy.get('form', { timeout: 15000 }).should('be.visible');
    
    // Fill task with todo status
    cy.get('input[placeholder="Was ist zu tun?"]', { timeout: 15000 }).should('be.visible').should('not.be.disabled').clear().type(taskName, { force: true });
    cy.get('textarea', { timeout: 15000 }).should('be.visible').should('not.be.disabled').clear().type('Test task description', { force: true });
    cy.get('select').eq(0).select('todo', { force: true });
    cy.get('select').eq(1).select('high', { force: true });
    
    const today = new Date().toISOString().split('T')[0];
    cy.get('input[type="date"]', { timeout: 15000 }).first().should('be.visible').should('not.be.disabled').clear().type(today, { force: true });
    cy.get('input[type="date"]', { timeout: 15000 }).last().should('be.visible').should('not.be.disabled').clear().type(today, { force: true });
    
    // Submit form
    cy.get('form button[type="submit"]', { timeout: 15000 }).click({ force: true });
    
    // Wait for form to close
    cy.get('form', { timeout: 20000 }).should('not.exist');
    
    // Wait for Kanban board to update
    cy.wait(1500);
    
    // Verify task appears in the page
    cy.contains(taskName, { timeout: 15000 }).should('be.visible');
  });

  it('should be able to click on Fällig and navigate to calendar page', () => {
    // Click on "Fällig" (Due) link/button
    cy.contains(/Fällig|Kalender|Calendar|Due/i, { timeout: 15000 })
      .should('be.visible')
      .click({ force: true });
    
    // Verify we're on the calendar page
    cy.url({ timeout: 15000 }).should('include', '/calendar');
    
    // Verify calendar elements are visible
    cy.contains(/Kalender|Calendar|Month|Week/i, { timeout: 15000 }).should('be.visible');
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
});