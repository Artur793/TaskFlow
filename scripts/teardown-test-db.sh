#!/bin/bash

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${BLUE}=== Stopping Test Database ===${NC}"

# Check if docker-compose is available
if ! command -v docker-compose &> /dev/null; then
    echo -e "${RED}docker-compose is not installed${NC}"
    exit 1
fi

# Check if containers are running
if docker-compose -f docker-compose.test.yml ps | grep -q "taskflow-test-db"; then
    echo -e "${BLUE}Stopping test database...${NC}"
    docker-compose -f docker-compose.test.yml stop
    
    if [ $? -eq 0 ]; then
        echo -e "${GREEN}Test database stopped successfully${NC}"
    else
        echo -e "${RED}Failed to stop test database${NC}"
        exit 1
    fi
else
    echo -e "${YELLOW}Test database is not running${NC}"
fi

echo -e "${BLUE}Removing test database containers...${NC}"
docker-compose -f docker-compose.test.yml down

if [ $? -eq 0 ]; then
    echo -e "${GREEN}Test database containers removed${NC}"
else
    echo -e "${RED}Failed to remove test database containers${NC}"
    exit 1
fi

echo -e "${GREEN}=== Test Database Teardown Complete ===${NC}"
