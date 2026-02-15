#!/bin/bash

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo -e "${BLUE}=== Starting Test Database Setup ===${NC}"

# Check if docker-compose is available
if ! command -v docker-compose &> /dev/null; then
    echo -e "${RED}docker-compose is not installed${NC}"
    exit 1
fi

# Start test database
echo -e "${BLUE}Starting test database...${NC}"
docker-compose -f docker-compose.test.yml up -d

# Wait for database to be healthy
echo -e "${BLUE}Waiting for database to be ready...${NC}"
max_attempts=30
attempt=0
while [ $attempt -lt $max_attempts ]; do
    if docker-compose -f docker-compose.test.yml exec -T test-db pg_isready -U taskflow_test_user -d taskflow_test > /dev/null 2>&1; then
        echo -e "${GREEN}Database is ready!${NC}"
        break
    fi
    echo "Waiting... (attempt $((attempt + 1))/$max_attempts)"
    sleep 2
    attempt=$((attempt + 1))
done

if [ $attempt -eq $max_attempts ]; then
    echo -e "${RED}Database failed to start within timeout${NC}"
    exit 1
fi

# Run migrations
echo -e "${BLUE}Running database migrations...${NC}"
export DATABASE_URL="postgresql://taskflow_test_user:taskflow_test_pass@localhost:5434/taskflow_test"
cd server
npm run db:migrate

if [ $? -ne 0 ]; then
    echo -e "${RED}Migrations failed${NC}"
    exit 1
fi
cd ..

echo -e "${GREEN}=== Test Database Setup Complete ===${NC}"
echo -e "${GREEN}Test database is running on localhost:5434${NC}"
echo -e "${GREEN}Database: taskflow_test${NC}"
echo -e "${GREEN}User: taskflow_test_user${NC}"
