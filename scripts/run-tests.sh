#!/bin/bash
# Run all tests with test database setup

echo "Starting test database..."
docker-compose -f docker-compose.test.yml up -d

echo "Waiting for database to be ready..."
sleep 15

export DATABASE_URL="postgresql://taskflow_test_user:taskflow_test_pass@localhost:5434/taskflow_test"
export TEST_DATABASE_URL="postgresql://taskflow_test_user:taskflow_test_pass@localhost:5434/taskflow_test"

echo "Running database migrations..."
cd server
npm run db:migrate

echo "Running integration tests..."
npm run test:integration

echo "Running unit tests..."
npm run test:unit

cd ..

echo "Running frontend tests..."
cd client
npm run test

cd ..

echo "Cleaning up test database..."
docker-compose -f docker-compose.test.yml down -v --remove-orphans

echo "Tests complete!"
