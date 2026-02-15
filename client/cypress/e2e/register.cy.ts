describe('Register E2E Test', () => {
  beforeEach(() => {
    cy.visit('/auth/login');
    cy.get('button').contains(/Registrieren/i, { timeout: 10000 }).should('be.visible').click({ force: true });
    cy.get('form').should('exist');
  });

  it('should load register form', () => {
    cy.contains(/Registrieren/i).should('be.visible');
  });

  it('should display email input', () => {
    cy.get('input[type="email"]', { timeout: 10000 }).should('exist');
  });

  it('should display password input', () => {
    cy.get('input[type="password"]').should('exist');
  });

  it('should display submit button', () => {
    cy.get('button').contains(/Registrieren/i, { timeout: 10000 }).should('be.visible');
  });

  it('should display login link', () => {
    cy.get('button').contains(/Anmelden/i).should('be.visible');
  });

  it('should navigate to login', () => {
    cy.get('button').contains(/Anmelden/i).click({ force: true });
  });

  it('should accept form fields', () => {
    cy.get('#firstName').type('Test', { force: true });
    cy.get('#lastName').type('User', { force: true });
    cy.get('#email').type('newuser@example.com', { force: true });
    cy.get('#telefonnummer').type('1234567890', { force: true });
    cy.get('#password').type('passwords123', { force: true });
    cy.get('#confirmPassword').type('passwords123', { force: true });
  });
});
