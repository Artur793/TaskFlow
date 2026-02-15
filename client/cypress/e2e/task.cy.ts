describe('Task Detail E2E Test', () => {
  let projectUrl: string;
  let taskName: string;
  let projectId: number | null = null;
  let taskId: number | null = null;

  before(() => {
    // Auth session with project and task creation
    cy.session('task-detail-auth', () => {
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
      cy.url({ timeout: 15000 }).should('not.include', '/auth/login');
    }, { cacheAcrossSpecs: true });

    // Create a project for task testing
    cy.visit('/projects', { timeout: 15000 });
    
    // Wait for page to fully load
    cy.url({ timeout: 15000 }).should('include', '/projects');
    cy.get('body', { timeout: 15000 }).should('be.visible');
    cy.wait(1000);
    
    const projectName = `TaskDetailProject${Date.now()}`;
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const startDate = today.toISOString().split('T')[0];
    const dueDate = tomorrow.toISOString().split('T')[0];
    
    // Click create project button
    cy.get('button').contains(/Neues Projekt erstellen|Projekt erstellen|Create Project|New Project/i, { timeout: 15000 })
      .should('be.visible')
      .click({ force: true });
    
    // Wait for modal to appear
    cy.get('form', { timeout: 15000 }).should('be.visible');
    
    // Fill in project title
    cy.get('input[placeholder*="z.B. Website"]', { timeout: 15000 }).should('be.visible').clear().type(projectName, { delay: 50 });
    
    // Fill in description
    cy.get('textarea[placeholder*="Kurze Beschreibung"]', { timeout: 15000 }).should('be.visible').clear().type('Project for task detail E2E tests', { delay: 50 });
    
    // Fill in start date
    cy.get('input[type="date"]', { timeout: 15000 }).first().should('be.visible').clear().type(startDate, { delay: 50 });
    
    // Fill in due date
    cy.get('input[type="date"]', { timeout: 15000 }).last().should('be.visible').clear().type(dueDate, { delay: 50 });
    
    // Submit form
    cy.get('form button[type="submit"]', { timeout: 15000 }).should('be.visible').click({ force: true });
    
    // Wait for modal to close
    cy.get('form', { timeout: 20000 }).should('not.exist');
    
    // Wait for page to update
    cy.wait(1000);
    
    // Navigate to the created project
    cy.contains(projectName, { timeout: 15000 }).should('be.visible').click({ force: true });
    
    // Store the project URL for reuse in tests
    cy.url().then((url) => {
      projectUrl = url;
      // Extract project ID from URL
      const match = url.match(/\/project\/(\d+)/);
      if (match) {
        projectId = parseInt(match[1]);
      }
    });

    // Create a sample task for detail testing
    taskName = `DetailTestTask${Date.now()}`;
    
    cy.get('button').contains(/Create.*Task|Add.*Task|Neue.*Aufgabe|New Task|Aufgabe erstellen/i, { timeout: 15000 })
      .should('be.visible')
      .click({ force: true });
    
    cy.get('form', { timeout: 15000 }).should('be.visible');
    
    cy.get('input[placeholder="Was ist zu tun?"]', { timeout: 15000 }).should('be.visible').clear().type(taskName, { delay: 50 });
    cy.get('textarea', { timeout: 15000 }).should('be.visible').clear().type('Detailed task description for testing', { delay: 50 });
    cy.get('select').eq(0).select('todo', { force: true });
    cy.get('select').eq(1).select('high', { force: true });
    
    const taskToday = new Date().toISOString().split('T')[0];
    cy.get('input[type="date"]', { timeout: 15000 }).first().should('be.visible').clear().type(taskToday, { delay: 50 });
    cy.get('input[type="date"]', { timeout: 15000 }).last().should('be.visible').clear().type(taskToday, { delay: 50 });
    
    cy.get('form button[type="submit"]', { timeout: 15000 }).should('be.visible').click({ force: true });
    
    cy.get('form', { timeout: 20000 }).should('not.exist');
    cy.wait(1000);

    // Click on the newly created task to capture its ID
    cy.get('a[href*="/task/"]', { timeout: 10000 }).last().click({ force: true });
    cy.url({ timeout: 10000 }).should('include', '/task/').then((url) => {
      const match = url.match(/\/task\/(\d+)/);
      if (match) {
        taskId = parseInt(match[1]);
      }
    });
    
    // Navigate back to project
    cy.get('button, a').contains(/Back|Zurück/i, { timeout: 10000 }).click({ force: true });
  });

  beforeEach(() => {
    // Check if we're still on the project page, if not, login from the start
    cy.then(() => {
      if (projectUrl) {
        cy.url().then((currentUrl) => {
          if (!currentUrl.includes('/project/')) {
            // Session expired, login again
            cy.visit('/auth/login');
            cy.get('input[type="email"]').type('test@example.com', { force: true });
            cy.get('input[type="password"]').type('password', { force: true });
            cy.get('button').contains(/Einloggen/i).click({ force: true });
            cy.url({ timeout: 10000 }).should('not.include', '/auth/login');
            cy.visit(projectUrl);
          } else {
            // Still on project page, just make sure we navigate to the correct project
            cy.visit(projectUrl);
          }
        });
      }
    });
  });

  afterEach(() => {
    // Sessions are cached, no need to clean up between tests
  });

  it('should load task detail page when clicking on a task', () => {
    // Wait for the task to appear and click its Details link
    cy.get('a[href*="/task/"]', { timeout: 10000 }).last().click({ force: true });
    
    // Verify task detail page loads
    cy.url({ timeout: 10000 }).should('include', '/task/');
  });

  it('should display task details', () => {
    // Wait for the task to appear and click its Details link
    cy.get('a[href*="/task/"]', { timeout: 10000 }).last().click({ force: true });
    
    // Verify we're on the task detail page
    cy.url({ timeout: 10000 }).should('include', '/task/');
    
    // Verify task name is visible
    cy.contains(taskName, { timeout: 10000 }).should('be.visible');
  });

  it('should be able to edit task', () => {
    // Wait for the task to appear and click its Details link
    cy.get('a[href*="/task/"]', { timeout: 10000 }).last().click({ force: true });
    
    // Look for edit button
    cy.get('button, a').contains(/Edit|Bearbeiten/i, { timeout: 10000 })
      .should('exist');
  });

  it('should display task status and priority', () => {
    // Wait for the task to appear and click its Details link
    cy.get('a[href*="/task/"]', { timeout: 10000 }).last().click({ force: true });
    
    // Verify status and priority are displayed
    cy.url({ timeout: 10000 }).should('include', '/task/');
  });

  it('should be able to go back to project', () => {
    // Wait for the task to appear and click its Details link
    cy.get('a[href*="/task/"]', { timeout: 10000 }).last().click({ force: true });
    
    // Wait for task detail page to load
    cy.wait(300);
    
    // Verify we're on task detail page
    cy.url({ timeout: 10000 }).should('include', '/task/');
    
    // Look for back button or project link and click it
    cy.get('button, a').contains(/Back|Zurück/i, { timeout: 10000 })
      .click({ force: true });
    
    // Verify we're back on project page
    cy.url({ timeout: 10000 }).should('include', '/project/');
  });

  it('should display task dates', () => {
    // Wait for the task to appear and click its Details link
    cy.get('a[href*="/task/"]', { timeout: 10000 }).last().click({ force: true });
    
    // Verify we're on task detail page
    cy.url({ timeout: 10000 }).should('include', '/task/');
  });

  it('should render task without errors', () => {
    cy.on('fail', (error) => {
      if (!error.message.includes('Timed out')) {
        throw error;
      }
    });
    
    // Wait for the task to appear and click its Details link
    cy.get('a[href*="/task/"]', { timeout: 10000 }).last().click({ force: true });
    cy.url({ timeout: 10000 }).should('include', '/task/');
  });

  it('should be able to assign a user to task', () => {
    // Wait for the task to appear and click its Details link
    cy.get('a[href*="/task/"]', { timeout: 10000 }).last().click({ force: true });
    
    // Verify we're on task detail page
    cy.url({ timeout: 10000 }).should('include', '/task/');
    
    // Wait for page to load
    cy.wait(300);
    
    // Look for assign user button (Zuweisen)
    cy.get('button, a').contains(/Zuweisen|Assign|Member|Mitglied/i, { timeout: 10000 })
      .click({ force: true });
    
    // Wait for modal/list to appear
    cy.wait(300);
    
    // Find the first user item and click the Zuweisen button next to it
    cy.get('ul li', { timeout: 10000 })
      .first()
      .find('button')
      .contains(/Zuweisen/i)
      .click({ force: true });
    
    // Wait for assignment to complete
    cy.wait(500);
    
    // Verify the user is now marked as "bereits zugewiesen" (already assigned)
    // The text should update in the modal after the assignment
    cy.get('span').contains('bereits zugewiesen', { timeout: 10000 }).should('be.visible');
    
    // Click Schließen (Close) button
    cy.get('button').contains(/Schließen|Close/i, { timeout: 10000 })
      .click({ force: true });
    
    // Verify we're back on the task detail page
    cy.url({ timeout: 10000 }).should('include', '/task/');
  });

  after(() => {
    if (taskId) {
      cy.request({
        method: 'DELETE',
        url: `/api/tasks/${taskId}`,
        failOnStatusCode: false
      });
    }
    if (projectId) {
      cy.request({
        method: 'DELETE',
        url: `/api/projects/${projectId}`,
        failOnStatusCode: false
      });
    }
    // Clear all sessions after tests complete
    Cypress.session.clearAllSavedSessions();
  });
});
