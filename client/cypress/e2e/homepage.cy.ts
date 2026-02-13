describe('HomePage E2E Test', () => {
  beforeEach(() => {
    cy.session('homepage-auth', () => {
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
    }, { cacheAcrossSpecs: true });
    cy.visit('/');
  });

  it('should load the homepage and display welcome message', () => {
    // Check for welcome heading in German or English
    cy.contains(/Willkommen|Welcome/i).should('be.visible');
  });

  it('should display dashboard metrics', () => {
    // Check that dashboard has metric cards
    cy.get('[data-discover="true"]').should('have.length.greaterThan', 0);
  });

  it('should have navigation links to main sections', () => {
    // Check for links to key pages
    cy.contains('a', /Tasks|Aufgaben/i).should('be.visible');
    cy.contains('a', /Projects|Projekte/i).should('be.visible');
    cy.contains('a', /Team/i).should('be.visible');
  });

  it('should navigate to Projects page when clicking project link', () => {
    cy.contains('a', /Projects|Projekte/i).click();
    cy.url().should('include', '/projects');
    cy.contains(/Projects|Projekte/i).should('be.visible');
  });

  it('should navigate to Tasks page when clicking tasks link', () => {
    cy.contains('a', /Tasks|Aufgaben/i).click();
    cy.url().should('include', '/tasks');
    cy.contains(/Tasks|Aufgaben/i).should('be.visible');
  });

  it('should navigate to Team page when clicking team link', () => {
    cy.contains('a', /Team/i).click();
    cy.url().should('include', '/team');
    cy.contains(/Team/i).should('be.visible');
  });

  after(() => {
    // Clear all sessions after tests complete
    Cypress.session.clearAllSavedSessions();
  });
});
