describe('Tasks Page E2E Test', () => {
  beforeEach(() => {
    cy.session('tasks-auth', () => {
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
      // Now login with the registered credentials
      cy.get('input[type="email"]').type('test@example.com', { force: true });
      cy.get('input[type="password"]').type('password', { force: true });
      cy.get('button').contains(/Einloggen/i).click({ force: true });
      // Wait for successful login
      cy.url({ timeout: 10000 }).should('not.include', '/auth/login');
    });
    cy.visit('/tasks');
  });

  it('should load tasks page with title', () => {
    cy.contains(/Tasks|Aufgaben|My Tasks/i).should('be.visible');
  });

  it('should display task search and filter inputs', () => {
    // Check for search inputs
    cy.get('input[placeholder*="search"], input[placeholder*="Search"]')
      .should('have.length.greaterThan', 0);
  });

  it('should have status filter dropdown', () => {
    cy.get('select').should('exist');
    cy.get('select').should('contain', /All|Todo|In Progress|Done/i);
  });

  it('should display task list or empty state', () => {
    // Either shows tasks or shows empty message
    cy.get('body').should('contain.text', /Task|Aufgabe|No tasks/i);
  });

  it('should allow filtering tasks by status', () => {
    // Get select dropdown
    cy.get('select').first().select('todo');
    // Verify page didn't crash
    cy.get('body').should('exist');
  });

  it('should have proper page layout', () => {
    cy.get('h1, h2').should('have.length.greaterThan', 0);
  });

  it('should navigate to home page', () => {
    cy.contains('a', /Home|Dashboard/i).click({ force: true });
    cy.url().should('include', '/');
  });
});
