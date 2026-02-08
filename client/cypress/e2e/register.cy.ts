describe('Register E2E Test', () => {
  beforeEach(() => {
    cy.visit('/auth/login');
    // Register is a button, not a link
    cy.get('button').contains(/Registrieren/i, { timeout: 10000 }).should('be.visible').click({ force: true });
    // Wait for register form to load
    cy.get('form').should('exist');
  });

  it('should load register form', () => {
    cy.contains(/Register|Registrieren|Create Account/i).should('be.visible');
  });

  it('should display register form inputs', () => {
    cy.get('input[type="email"]', { timeout: 10000 }).should('exist');
    cy.get('input[type="password"]').should('exist');
  });

  it('should display register submit button', () => {
    cy.get('button').contains(/Register|Registrieren|Sign Up|Create/i, { timeout: 10000 }).should('be.visible');
  });

  it('should have login link to go back', () => {
    cy.get('button').contains(/Sign in|Login|Anmelden/i).should('be.visible');
  });

  it('should navigate back to login when clicking login link', () => {
    cy.get('button').contains(/Sign in|Login|Anmelden/i).click({ force: true });
  });

  it('should allow entering all register form fields', () => {
    cy.get('#firstName').type('Test', { force: true });
    cy.get('#lastName').type('User', { force: true });
    cy.get('#email').type('newuser@example.com', { force: true });
    cy.get('#telefonnummer').type('1234567890', { force: true });
    cy.get('#password').type('passwords123', { force: true });
    cy.get('#confirmPassword').type('passwords123', { force: true });
  });
});
