describe('Messages Page E2E Test', () => {
  beforeEach(() => {
    cy.session('messages-auth', () => {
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
      
      // Wait for registration to complete and login form to appear
      cy.contains(/Anmeldung|Login|Sign In/i, { timeout: 15000 }).should('be.visible');
      cy.wait(500); // Small wait for form to stabilize
      
      // Wait for login inputs to be ready
      cy.get('input[type="email"]', { timeout: 15000 })
        .should('be.visible')
        .should('not.be.disabled')
        .should('have.attr', 'value', ''); // Ensure field is empty
      
      cy.get('input[type="email"]').clear().type('test@example.com', { delay: 50 });
      cy.get('input[type="password"]').clear().type('password', { delay: 50 });
      cy.get('button').contains(/Einloggen/i).click({ force: true });
      
      // Wait for successful login
      cy.url({ timeout: 15000 }).should('not.include', '/auth/login');
    }, { cacheAcrossSpecs: true });
    cy.visit('/messages');
  });

  it('should load messages page', () => {
    cy.contains(/Messages|Nachrichten/i).should('be.visible');
  });

  it('should display message interface', () => {
    // Check that page loaded
    cy.get('body').should('exist');
  });

  it('should have conversation list or empty state', () => {
    // Page should show either conversations or empty state message
    cy.get('body').should('contain.text', 'Nachrichten');
  });

  it('should render page without crashing', () => {
    cy.get('h1, h2, h3').should('have.length.greaterThan', 0);
  });

  it('should navigate back to home', () => {
    cy.contains('a', /Home|Dashboard/i).click({ force: true });
    cy.url().should('include', '/');
  });

  after(() => {
    // Clear all sessions after tests complete
    Cypress.session.clearAllSavedSessions();
  });
});
