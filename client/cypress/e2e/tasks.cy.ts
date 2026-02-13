describe('Tasks Assignment E2E Test', () => {
  let projectName: string;
  let taskName: string;
  let projectId: number | null = null;
  let taskId: number | null = null;

  beforeEach(() => {
    // Auth session with project and task creation
    cy.session('task-assign-auth', () => {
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
    projectName = `TaskAssignProject${Date.now()}`;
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
    cy.get('textarea[placeholder*="Kurze Beschreibung"]', { timeout: 10000 }).type('Project for task assignment E2E tests', { force: true });
    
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
    
    // Capture project ID from URL
    cy.url().then((url) => {
      const match = url.match(/\/project\/(\d+)/);
      if (match) {
        projectId = parseInt(match[1]);
      }
    });

        // Create a task
    taskName = `AssignTask${Date.now()}`;
    
    cy.get('button').contains(/Create.*Task|Add.*Task|Neue.*Aufgabe|New Task|Aufgabe erstellen/i, { timeout: 10000 })
      .should('be.visible')
      .click({ force: true });
    
    cy.get('form', { timeout: 10000 }).should('be.visible');
    
    cy.get('input[placeholder="Was ist zu tun?"]', { timeout: 10000 }).type(taskName, { force: true });
    cy.get('textarea', { timeout: 10000 }).type('Task for assignment testing', { force: true });
    cy.get('select').eq(0).select('todo', { force: true });
    cy.get('select').eq(1).select('high', { force: true });
    
    const taskToday = new Date().toISOString().split('T')[0];
    cy.get('input[type="date"]', { timeout: 10000 }).first().type(taskToday, { force: true });
    cy.get('input[type="date"]', { timeout: 10000 }).last().type(taskToday, { force: true });
    
    cy.get('form button[type="submit"]', { timeout: 10000 }).should('be.visible').click({ force: true });
    
    cy.get('form', { timeout: 10000 }).should('not.exist');
    cy.wait(300);

    // Assign the task to our profile
    cy.get('a[href*="/task/"]', { timeout: 10000 }).last().click({ force: true });
    cy.url({ timeout: 10000 }).should('include', '/task/').then((url) => {
      const match = url.match(/\/task\/(\d+)/);
      if (match) {
        taskId = parseInt(match[1]);
      }
    });
    cy.wait(300);

    // Click Zuweisen button
    cy.get('button, a').contains(/Zuweisen|Assign/i, { timeout: 10000 })
      .click({ force: true });
    
    cy.wait(300);

    // Click the Zuweisen button for the first user (ourselves - Test User)
    cy.get('ul li', { timeout: 10000 })
      .first()
      .find('button')
      .contains(/Zuweisen/i)
      .click({ force: true });
    
    cy.wait(500);

    // Verify assignment was successful
    cy.get('span').contains('bereits zugewiesen', { timeout: 10000 }).should('be.visible');

    // Close the modal
    cy.get('button').contains(/Schließen|Close/i, { timeout: 10000 })
      .click({ force: true });
    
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
    cy.get('button, a').contains(/Back|Zurück/i, { timeout: 10000 })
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
