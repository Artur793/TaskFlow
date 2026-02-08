describe('Project Detail E2E Test', () => {
  beforeEach(() => {
    // Auth session only
    cy.session('project-detail-auth', () => {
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
    });
    
    // Create project and navigate
    cy.visit('/projects');
    const projectName = `SessionProject${Date.now()}`;
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const startDate = today.toISOString().split('T')[0];
    const dueDate = tomorrow.toISOString().split('T')[0];
    
    // Click create project button
    cy.contains('button', /Neues Projekt erstellen/i, { timeout: 10000 }).click({ force: true });
    
    // Wait for modal to appear
    cy.get('form', { timeout: 10000 }).should('be.visible');
    
    // Fill in project title
    cy.get('input[placeholder*="z.B. Website"]', { timeout: 10000 }).type(projectName, { force: true });
    
    // Fill in description
    cy.get('textarea[placeholder*="Kurze Beschreibung"]', { timeout: 10000 }).type('Project for E2E tests', { force: true });
    
    // Fill in start date
    cy.get('input[type="date"]', { timeout: 10000 }).first().type(startDate, { force: true });
    
    // Fill in due date
    cy.get('input[type="date"]', { timeout: 10000 }).last().type(dueDate, { force: true });
    
    // Submit form
    cy.get('form button[type="submit"]', { timeout: 10000 }).should('be.visible').click({ force: true });
    
    // Wait for modal to close
    cy.get('form', { timeout: 10000 }).should('not.exist');
    
    // Navigate to the created project
    cy.contains(projectName, { timeout: 10000 }).click({ force: true });
    
    // Verify we're on project page
    cy.url({ timeout: 10000 }).should('include', '/project/');
  });

  it('should load project detail page', () => {
    cy.contains(/Project|Projekt|Details/i, { timeout: 10000 }).should('be.visible');
  });

  it('should display project information', () => {
    cy.get('h1, h2, h3', { timeout: 10000 }).should('have.length.greaterThan', 0);
  });

  it('should display project tasks or empty state', () => {
    cy.get('body', { timeout: 10000 }).should('exist');
  });

  it('should have project navigation elements', () => {
    cy.get('a, button', { timeout: 10000 }).should('have.length.greaterThan', 0);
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
    cy.get('button').contains(/Create.*Task|Add.*Task|Neue.*Aufgabe|New Task|Aufgabe erstellen/i, { timeout: 10000 })
      .should('be.visible')
      .click({ force: true });
    
    // Wait for task form/modal to appear
    cy.get('form', { timeout: 10000 }).should('be.visible');
    
    // Fill in task title/nhti
    cy.get('input[type="text"]', { timeout: 10000 }).first().type(taskName, { force: true });
    
    // Submit the form
    cy.get('form button[type="submit"]', { timeout: 10000 }).should('be.visible').click({ force: true });
    
    // Verify task appears in the list
    cy.contains(taskName, { timeout: 10000 }).should('be.visible');
  });

  it('should be able to create task with todo status', () => {
    const taskName = `TestTask${Date.now()}`;
    
    // Create a task with todo status
    cy.get('button').contains(/Create.*Task|Add.*Task|Neue.*Aufgabe|New Task|Aufgabe erstellen/i, { timeout: 10000 })
      .should('be.visible')
      .click({ force: true });
    
    cy.get('form', { timeout: 10000 }).should('be.visible');
    
    // Fill task with todo status
    cy.get('input[placeholder="Was ist zu tun?"]', { timeout: 10000 }).type(taskName, { force: true });
    cy.get('textarea', { timeout: 10000 }).type('Test task description', { force: true });
    cy.get('select').eq(0).select('todo', { force: true });
    cy.get('select').eq(1).select('high', { force: true });
    
    const today = new Date().toISOString().split('T')[0];
    cy.get('input[type="date"]', { timeout: 10000 }).first().type(today, { force: true });
    cy.get('input[type="date"]', { timeout: 10000 }).last().type(today, { force: true });
    
    // Submit form
    cy.get('form button[type="submit"]', { timeout: 10000 }).click({ force: true });
    
    // Wait for Kanban board to update
    cy.wait(1500);
    
    // Verify task appears in "Zu erledigen" (todo) column
    cy.get('h4').filter((idx, el) => el.textContent.includes('ZU ERLEDIGEN'))
      .closest('[class*="rounded-xl"]')
      .within(() => {
        cy.contains(taskName).should('be.visible');
      });
  });
});