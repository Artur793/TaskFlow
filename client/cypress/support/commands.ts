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
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Cypress {
    interface Chainable {
      login(): void;
    }
  }
}

// Login command for authenticated tests using session
Cypress.Commands.add('login', () => {
  cy.session('login-session', () => {
    cy.visit('/auth/login');
    cy.get('input[type="email"]', { timeout: 10000 }).type('test@example.com', { force: true });
    cy.get('input[type="password"]').type('password', { force: true });
    cy.get('button').contains(/Sign In|Anmelden|Login/i, { timeout: 10000 }).click({ force: true });
    cy.url({ timeout: 10000 }).should('not.include', '/auth/login');
  });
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