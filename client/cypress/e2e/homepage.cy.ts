describe('HomePage E2E Test', () => {
  beforeEach(() => {
    cy.session('homepage-auth', () => {
      cy.visit('/auth/login');
      cy.get('button').contains(/Registrieren/i, { timeout: 15000 }).should('be.visible').click({ force: true });
      cy.get('form').should('exist');
      cy.get('#firstName').should('be.visible').should('not.be.disabled').clear().type('Test', { force: true });
      cy.get('#lastName').should('be.visible').should('not.be.disabled').clear().type('User', { force: true });
      cy.get('#email').should('be.visible').should('not.be.disabled').clear().type('test@example.com', { force: true });
      cy.get('#telefonnummer').should('be.visible').should('not.be.disabled').clear().type('1234567890', { force: true });
      cy.get('#password').should('be.visible').should('not.be.disabled').clear().type('password', { force: true });
      cy.get('#confirmPassword').should('be.visible').should('not.be.disabled').clear().type('password', { force: true });
      cy.get('button').contains(/Registrieren/i).click({ force: true });
      cy.contains(/Anmeldung/i, { timeout: 15000 }).should('be.visible');
      cy.wait(500);
      cy.get('input[type="email"]', { timeout: 15000 }).should('be.visible').should('not.be.disabled').should('have.attr', 'value', '');
      cy.get('input[type="email"]').clear().type('test@example.com', { delay: 50 });
      cy.get('input[type="password"]').clear().type('password', { delay: 50 });
      cy.get('button').contains(/Einloggen/i).click({ force: true });
      cy.url({ timeout: 15000 }).should('not.include', '/auth/login');
    }, { cacheAcrossSpecs: true });
    cy.visit('/');
  });

  it('should load homepage', () => {
    cy.contains(/Willkommen/i).should('be.visible');
  });

  it('should display metric cards', () => {
    cy.get('[data-discover="true"]').should('have.length.greaterThan', 0);
  });

  it('should display navigation links', () => {
    cy.contains('a', /Aufgaben/i).should('be.visible');
    cy.contains('a', /Projekte/i).should('be.visible');
    cy.contains('a', /Team/i).should('be.visible');
  });

  it('should navigate to Projects page', () => {
    cy.contains('a', /Projekte/i).click();
    cy.url().should('include', '/projects');
    cy.contains(/Projekte/i).should('be.visible');
  });

  it('should navigate to Tasks page', () => {
    cy.contains('a', /Aufgaben/i).click();
    cy.url().should('include', '/tasks');
    cy.contains(/Aufgaben/i).should('be.visible');
  });

  it('should navigate to Team page', () => {
    cy.contains('a', /Team/i).click();
    cy.url().should('include', '/team');
    cy.contains(/Team/i).should('be.visible');
  });

  after(() => {
    // Clear all sessions after tests complete
    Cypress.session.clearAllSavedSessions();
  });
});
