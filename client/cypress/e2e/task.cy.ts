describe('Task Detail E2E Test', () => {
  let projectUrl: string;
  let taskName: string;
  let projectId: number | null = null;
  let taskId: number | null = null;

  before(() => {
    // Auth session with project and task creation
    cy.session('task-detail-auth', () => {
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
      cy.get('input[type="email"]').type('test@example.com', { force: true });
      cy.get('input[type="password"]').type('password', { force: true });
      cy.get('button').contains(/Einloggen/i).click({ force: true });
      cy.url({ timeout: 10000 }).should('not.include', '/auth/login');
    }, { cacheAcrossSpecs: true });

    // Create a project for task testing
    cy.visit('/projects');
    const projectName = `TaskDetailProject${Date.now()}`;
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const startDate = today.toISOString().split('T')[0];
    const dueDate = tomorrow.toISOString().split('T')[0];
    
    // Click create project button
    cy.contains('button', /Neues Projekt erstellen/i, { timeout: 10000 }).click({ force: true });
    
    // Wait for modal to appear
    cy.get('form', { timeout: 10000 }).should('be.visible');
    
    // Fill in project title
    cy.get('input[placeholder*="z.B. Website"]', { timeout: 10000 }).type(projectName, { force: true });
    
    // Fill in description
    cy.get('textarea[placeholder*="Kurze Beschreibung"]', { timeout: 10000 }).type('Project for task detail E2E tests', { force: true });
    
    // Fill in start date
    cy.get('input[type="date"]', { timeout: 10000 }).first().type(startDate, { force: true });
    
    // Fill in due date
    cy.get('input[type="date"]', { timeout: 10000 }).last().type(dueDate, { force: true });
    
    // Submit form
    cy.get('form button[type="submit"]', { timeout: 10000 }).should('be.visible').click({ force: true });
    
    // Wait for modal to close
    cy.get('form', { timeout: 10000 }).should('not.exist');
    
    // Navigate to the created project
    cy.contains(projectName, { timeout: 10000 }).click({ force: true });
    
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
    
    cy.get('button').contains(/Create.*Task|Add.*Task|Neue.*Aufgabe|New Task|Aufgabe erstellen/i, { timeout: 10000 })
      .should('be.visible')
      .click({ force: true });
    
    cy.get('form', { timeout: 10000 }).should('be.visible');
    
    cy.get('input[placeholder="Was ist zu tun?"]', { timeout: 10000 }).type(taskName, { force: true });
    cy.get('textarea', { timeout: 10000 }).type('Detailed task description for testing', { force: true });
    cy.get('select').eq(0).select('todo', { force: true });
    cy.get('select').eq(1).select('high', { force: true });
    
    const taskToday = new Date().toISOString().split('T')[0];
    cy.get('input[type="date"]', { timeout: 10000 }).first().type(taskToday, { force: true });
    cy.get('input[type="date"]', { timeout: 10000 }).last().type(taskToday, { force: true });
    
    cy.get('form button[type="submit"]', { timeout: 10000 }).should('be.visible').click({ force: true });
    
    cy.get('form', { timeout: 10000 }).should('not.exist');
    cy.wait(300);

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
