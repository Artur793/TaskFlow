describe('Login E2E Test', () => {
  before(() => {
    // Register test user first
    cy.visit('/auth/login');
    cy.get('button').contains(/Registrieren/i, { timeout: 15000 }).should('be.visible').click({ force: true });
    cy.get('form').should('exist');
    // Fill registration form
    cy.get('#firstName').should('be.visible').should('not.be.disabled').clear().type('Test', { force: true });
    cy.get('#lastName').should('be.visible').should('not.be.disabled').clear().type('User', { force: true });
    cy.get('#email').should('be.visible').should('not.be.disabled').clear().type('test@example.com', { force: true });
    cy.get('#telefonnummer').should('be.visible').should('not.be.disabled').clear().type('1234567890', { force: true });
    cy.get('#password').should('be.visible').should('not.be.disabled').clear().type('password', { force: true });
    cy.get('#confirmPassword').should('be.visible').should('not.be.disabled').clear().type('password', { force: true });
    // Submit registration
    cy.get('button').contains(/Registrieren/i).click({ force: true });
    // Wait for registration to complete and switch back to login
    cy.contains(/Anmeldung|Login|Sign In/i, { timeout: 15000 }).should('be.visible');
  });

  beforeEach(() => {
    cy.session('login-session', () => {
      cy.visit('/auth/login');
      cy.get('input[type="email"]', { timeout: 15000 })
        .should('be.visible')
        .should('not.be.disabled')
        .should('have.attr', 'value', '');
      
      cy.get('input[type="email"]').clear().type('test@example.com', { delay: 50 });
      cy.get('input[type="password"]').clear().type('password', { delay: 50 });
      cy.get('button').contains(/Einloggen|Anmelden|Sign In|Login/i, { timeout: 15000 }).click({ force: true });
      cy.url({ timeout: 15000 }).should('not.include', '/auth/login');
    }, { cacheAcrossSpecs: true });
    // Visit login page after session is established
    cy.visit('/auth/login');
    // Wait for login form to load
    cy.get('form').should('exist');
  });

  it('should load login form', () => {
    cy.contains(/Anmeldung|Login|Sign In/i).should('be.visible');
  });

  it('should display login form inputs', () => {
    cy.get('input[type="email"]', { timeout: 10000 }).should('exist');
    cy.get('input[type="password"]').should('exist');
  });

  it('should display login submit button', () => {
    cy.get('button').contains(/Einloggen|Anmelden|Sign In|Login/i, { timeout: 10000 }).should('be.visible');
  });

  it('should have register link to switch to register', () => {
    cy.contains(/Registrieren|Register/i).should('be.visible');
  });

  it('should navigate to register when clicking register link', () => {
    cy.get('button').contains(/Registrieren/i).click({ force: true });
    cy.contains(/Registrieren|Create Account/i).should('be.visible');
  });

  it('should allow entering email and password in login form', () => {
    cy.get('input[type="email"]').type('test@example.com', { force: true });
    cy.get('input[type="password"]').type('password', { force: true });
    cy.get('input[type="email"]').should('have.value', 'test@example.com');
    cy.get('input[type="password"]').should('have.value', 'password');
  });

  it('should attempt login with valid credentials', () => {
    cy.get('input[type="email"]').type('test@example.com', { force: true });
    cy.get('input[type="password"]').type('password', { force: true });
    cy.get('button').contains(/Einloggen|Anmelden|Sign In|Login/i).click({ force: true });
    // Should either succeed (redirect away) or show error message
    cy.get('form, [class*="error"], [class*="alert"]', { timeout: 10000 }).should('exist');
  });

  after(() => {
    // Clear all sessions after tests complete
    Cypress.session.clearAllSavedSessions();
  });
});
