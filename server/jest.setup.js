/**
 * Jest Setup File for Integration Tests
 * Ensures test environment variables are properly set before tests run
 */

// Set default test database URL if not provided
if (!process.env.TEST_DATABASE_URL && !process.env.DATABASE_URL) {
    process.env.TEST_DATABASE_URL = 'postgresql://taskflow_test_user:taskflow_test_pass@localhost:5434/taskflow_test';
}

// Ensure we're using the test database
if (!process.env.TEST_DATABASE_URL) {
    process.env.TEST_DATABASE_URL = process.env.DATABASE_URL;
}

console.log('Test Environment Setup:');
console.log(`Database URL: ${process.env.TEST_DATABASE_URL?.replace(/:[^@]*@/, ':***@')}`);
