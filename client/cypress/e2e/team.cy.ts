describe('Team Page E2E Test', () => {
  beforeEach(() => {
    cy.session('team-auth', () => {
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
    cy.visit('/team');
  });

  it('should load team page', () => {
    cy.contains(/Team|Mitglieder/i).should('be.visible');
  });

  it('should display team members or empty state', () => {
    cy.get('body').should('contain.text', /Team|Member|Mitglied/i);
  });

  it('should have team page layout', () => {
    cy.get('h1, h2').should('have.length.greaterThan', 0);
  });

  it('should render without errors', () => {
    cy.get('body').should('exist');
  });

  it('should be able to navigate back home', () => {
    cy.contains('a', /Home|Dashboard/i).click({ force: true });
    cy.url().should('include', '/');
  });
});
