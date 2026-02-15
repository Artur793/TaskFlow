describe('Tasks Assignment E2E Test', () => {
  let projectName: string;
  let taskName: string;
  let projectId: number | null = null;
  let taskId: number | null = null;

  beforeEach(() => {
    cy.session('task-assign-auth', () => {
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
      cy.get('input[type="email"]', { timeout: 15000 }).should('be.visible').should('not.be.disabled').should('have.attr', 'value', '');
      cy.get('input[type="email"]').clear().type('test@example.com', { delay: 50 });
      cy.get('input[type="password"]').clear().type('password', { delay: 50 });
      cy.get('button').contains(/Einloggen/i).click({ force: true });
      cy.url({ timeout: 15000 }).should('not.include', '/auth/login');
    }, { cacheAcrossSpecs: true });
    cy.visit('/projects', { timeout: 15000 });
    cy.url({ timeout: 15000 }).should('include', '/projects');
    cy.get('body', { timeout: 15000 }).should('be.visible');
    cy.wait(1000);
    
    projectName = `TaskAssignProject${Date.now()}`;
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const startDate = today.toISOString().split('T')[0];
    const dueDate = tomorrow.toISOString().split('T')[0];
    
    cy.get('button').contains(/Neues Projekt erstellen/i, { timeout: 15000 }).should('be.visible').click({ force: true });
    cy.get('form', { timeout: 15000 }).should('be.visible');
    cy.get('input[placeholder*="z.B. Website"]', { timeout: 15000 }).should('be.visible').clear().type(projectName, { delay: 50 });
    cy.get('textarea[placeholder*="Kurze Beschreibung"]', { timeout: 15000 }).should('be.visible').clear().type('Project for task assignment E2E tests', { delay: 50 });
    cy.get('input[type="date"]', { timeout: 15000 }).first().should('be.visible').clear().type(startDate, { delay: 50 });
    cy.get('input[type="date"]', { timeout: 15000 }).last().should('be.visible').clear().type(dueDate, { delay: 50 });
    cy.get('form button[type="submit"]', { timeout: 15000 }).should('be.visible').click({ force: true });
    cy.get('form', { timeout: 20000 }).should('not.exist');
    cy.wait(1000);
    cy.contains(projectName, { timeout: 15000 }).should('be.visible').click({ force: true });
    
    // Capture project ID from URL
    cy.url().then((url) => {
      const match = url.match(/\/project\/(\d+)/);
      if (match) {
        projectId = parseInt(match[1]);
      }
    });

    taskName = `AssignTask${Date.now()}`;
    cy.get('button').contains(/Neue Aufgabe erstellen|Aufgabe erstellen/i, { timeout: 15000 }).should('be.visible').click({ force: true });
    cy.get('form', { timeout: 15000 }).should('be.visible');
    cy.get('input[placeholder="Was ist zu tun?"]', { timeout: 15000 }).should('be.visible').clear().type(taskName, { delay: 50 });
    cy.get('textarea', { timeout: 15000 }).should('be.visible').clear().type('Task for assignment testing', { delay: 50 });
    cy.get('select').eq(0).select('todo', { force: true });
    cy.get('select').eq(1).select('high', { force: true });
    const taskToday = new Date().toISOString().split('T')[0];
    cy.get('input[type="date"]', { timeout: 15000 }).first().should('be.visible').clear().type(taskToday, { delay: 50 });
    cy.get('input[type="date"]', { timeout: 15000 }).last().should('be.visible').clear().type(taskToday, { delay: 50 });
    cy.get('form button[type="submit"]', { timeout: 15000 }).should('be.visible').click({ force: true });
    cy.get('form', { timeout: 20000 }).should('not.exist');
    cy.wait(1000);
    cy.get('a[href*="/task/"]', { timeout: 10000 }).last().click({ force: true });
    cy.url({ timeout: 10000 }).should('include', '/task/').then((url) => {
      const match = url.match(/\/task\/(\d+)/);
      if (match) {
        taskId = parseInt(match[1]);
      }
    });
    cy.wait(300);
    cy.get('button, a').contains(/Zuweisen|ändern/i, { timeout: 10000 }).click({ force: true });
    cy.wait(300);
    cy.get('body').then(($body) => {
      if (!$body.text().includes('bereits zugewiesen')) {
        cy.get('ul li', { timeout: 10000 }).first().find('button').contains(/Zuweisen/i).click({ force: true });
      }
    });
    cy.wait(500);
    cy.get('button').contains(/Schließen/i, { timeout: 10000 }).click({ force: true });
    
    cy.wait(300);

    // Navigate to tasks page
    cy.visit('/tasks');
    cy.wait(300);
  });

  it('should display the task in the task list', () => {
    // Find and scroll task into view if needed
    cy.contains(taskName, { timeout: 10000 })
      .scrollIntoView()
      .should('be.visible');
    
    // Find and scroll project name into view if needed
    cy.contains(projectName, { timeout: 10000 })
      .scrollIntoView()
      .should('be.visible');
  });

  it('should show task details like status and priority', () => {
    // Find the task, scroll into view, and check details
    cy.contains(taskName, { timeout: 10000 })
      .scrollIntoView()
      .closest('div')
      .within(() => {
        // Verify status badge (todo, in_progress, done, or unsuccessful)
        cy.contains(/todo|in_progress|done|unsuccessful/i, { timeout: 10000 }).should('exist');
        
        // Verify priority badge (low, medium, or high)
        cy.contains(/low|medium|high/i, { timeout: 10000 }).should('exist');
      });
  });

  it('should be able to navigate to task detail from list', () => {
    // Scroll task into view and click to open detail page
    cy.contains(taskName, { timeout: 10000 })
      .scrollIntoView()
      .click({ force: true });
    
    // Verify we're on the task detail page
    cy.url({ timeout: 10000 }).should('include', '/task/');
    
    // Scroll back button into view and click to return to tasks list
    cy.get('button, a').contains(/Zurück/i, { timeout: 10000 })
      .scrollIntoView()
      .click({ force: true });
    
    // Verify we're back on the tasks list page
    cy.url({ timeout: 10000 }).should('include', '/tasks');
  });

  after(() => {
    if (projectId) {
      cy.request({
        method: 'DELETE',
        url: `/api/projects/${projectId}`,
        failOnStatusCode: false
      });
    }
    if (taskId) {
      cy.request({
        method: 'DELETE',
        url: `/api/tasks/${taskId}`,
        failOnStatusCode: false
      });
    }
    // Clear all sessions after tests complete
    Cypress.session.clearAllSavedSessions();
  });
});
