/// <reference types="cypress" />
import '@4tw/cypress-drag-drop';

// ***********************************************
// This example commands.ts shows you how to
// create various custom commands and overwrite
// existing commands.
//
// For more comprehensive examples of custom
// commands please read more here:
// https://on.cypress.io/custom-commands
// ***********************************************

declare global {
  namespace Cypress {
    interface Chainable {
      login(): void;
      registerAndLogin(email?: string, password?: string): void;
    }
  }
}

const TEST_EMAIL = 'test@example.com';
const TEST_PASSWORD = 'password';

// Enhanced login command that registers user if doesn't exist
Cypress.Commands.add('registerAndLogin', (email = TEST_EMAIL, password = TEST_PASSWORD) => {
  cy.session(`login-${email}`, () => {
    cy.visit('/auth/login');
    
    // Wait for login form to be ready
    cy.get('input[type="email"]', { timeout: 10000 }).should('be.visible').should('not.be.disabled');
    
    // Try to login first
    cy.get('input[type="email"]').clear().type(email, { force: true });
    cy.get('input[type="password"]').clear().type(password, { force: true });
    cy.get('button').contains(/Einloggen|Sign In|Anmelden|Login/i, { timeout: 10000 }).click({ force: true });
    
    // If login URL persists after 5 seconds, likely user doesn't exist - register instead
    cy.url({ timeout: 5000 }).then((url) => {
      if (url.includes('/auth/login')) {
        // User doesn't exist, navigate to register
        cy.get('button').contains(/Registrieren|Register/i, { timeout: 10000 }).should('be.visible').click({ force: true });
        
        // Wait for registration form to be ready
        cy.get('form', { timeout: 10000 }).should('exist');
        cy.get('#firstName', { timeout: 10000 }).should('be.visible').should('not.be.disabled');
        
        // Fill registration form
        cy.get('#firstName').clear().type('Test', { force: true });
        cy.get('#lastName').clear().type('User', { force: true });
        cy.get('input[type="email"]').clear().type(email, { force: true });
        cy.get('#telefonnummer').clear().type('1234567890', { force: true });
        cy.get('#password').clear().type(password, { force: true });
        cy.get('#confirmPassword').clear().type(password, { force: true });
        cy.get('button').contains(/Registrieren|Register|Sign Up/i).click({ force: true });
        
        // Wait for redirect to login page
        cy.contains(/Anmeldung|Login|Sign In/i, { timeout: 10000 }).should('be.visible');
        
        // Wait for login form to be ready again
        cy.get('input[type="email"]', { timeout: 10000 }).should('be.visible').should('not.be.disabled');
        
        // Login with the registered credentials
        cy.get('input[type="email"]').clear().type(email, { force: true });
        cy.get('input[type="password"]').clear().type(password, { force: true });
        cy.get('button').contains(/Einloggen|Sign In|Login/i).click({ force: true });
      }
    });
    
    // Verify logged in
    cy.url({ timeout: 10000 }).should('not.include', '/auth/login');
  }, { cacheAcrossSpecs: true });
});

// Simple login command for tests that expect user already exists
Cypress.Commands.add('login', () => {
  cy.registerAndLogin();
});

export {};

// -- This is a parent command --
// Cypress.Commands.add('login', (email, password) => { ... })
//
//
// -- This is a child command --
// Cypress.Commands.add('drag', { prevSubject: 'element'}, (subject, options) => { ... })
//
//
// -- This is a dual command --
// Cypress.Commands.add('dismiss', { prevSubject: 'optional'}, (subject, options) => { ... })
//
//
// -- This will overwrite an existing command --
// Cypress.Commands.overwrite('visit', (originalFn, url, options) => { ... })
//
// declare global {
//   namespace Cypress {
//     interface Chainable {
//       login(email: string, password: string): Chainable<void>
//       drag(subject: string, options?: Partial<TypeOptions>): Chainable<Element>
//       dismiss(subject: string, options?: Partial<TypeOptions>): Chainable<Element>
//       visit(originalFn: CommandOriginalFn, url: string, options: Partial<VisitOptions>): Chainable<Element>
//     }
//   }
// }