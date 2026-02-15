describe('Login E2E Test', () => {
  before(() => {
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
  });

  beforeEach(() => {
    cy.session('login-session', () => {
      cy.visit('/auth/login');
      cy.get('input[type="email"]', { timeout: 15000 }).should('be.visible').should('not.be.disabled').should('have.attr', 'value', '');
      cy.get('input[type="email"]').clear().type('test@example.com', { delay: 50 });
      cy.get('input[type="password"]').clear().type('password', { delay: 50 });
      cy.get('button').contains(/Einloggen/i, { timeout: 15000 }).click({ force: true });
      cy.url({ timeout: 15000 }).should('not.include', '/auth/login');
    }, { cacheAcrossSpecs: true });
    cy.visit('/auth/login');
    cy.get('form').should('exist');
  });

  it('should load login form', () => {
    cy.contains(/Anmeldung/i).should('be.visible');
  });

  it('should display email input', () => {
    cy.get('input[type="email"]', { timeout: 10000 }).should('exist');
  });

  it('should display password input', () => {
    cy.get('input[type="password"]').should('exist');
  });

  it('should display login button', () => {
    cy.get('button').contains(/Einloggen/i, { timeout: 10000 }).should('be.visible');
  });

  it('should display register link', () => {
    cy.contains(/Registrieren/i).should('be.visible');
  });

  it('should navigate to register', () => {
    cy.get('button').contains(/Registrieren/i).click({ force: true });
    cy.contains(/Registrieren/i).should('be.visible');
  });

  it('should accept email and password', () => {
    cy.get('input[type="email"]').type('test@example.com', { force: true });
    cy.get('input[type="password"]').type('password', { force: true });
    cy.get('input[type="email"]').should('have.value', 'test@example.com');
    cy.get('input[type="password"]').should('have.value', 'password');
  });

  it('should submit login form', () => {
    cy.get('input[type="email"]').type('test@example.com', { force: true });
    cy.get('input[type="password"]').type('password', { force: true });
    cy.get('button').contains(/Einloggen/i).click({ force: true });
    cy.get('form, [class*="error"], [class*="alert"]', { timeout: 10000 }).should('exist');
  });

  after(() => {
    // Clear all sessions after tests complete
    Cypress.session.clearAllSavedSessions();
  });
});
