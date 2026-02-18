#!/bin/bash

# Configuration
REMOTE_USER="root"
REMOTE_HOST="24.199.121.161"
REMOTE_DIR="/app/events2"

# Build Project
echo "Building project locally..."
npm run build

if [ $? -ne 0 ]; then
    echo "Build failed. Aborting deployment."
    exit 1
fi

# Create remote directory
echo "Creating remote directory..."
ssh $REMOTE_USER@$REMOTE_HOST "mkdir -p $REMOTE_DIR"

# Copy files
echo "Copying files to remote server..."
scp -r dist dist-server package.json package-lock.json Dockerfile docker-compose.yml .env $REMOTE_USER@$REMOTE_HOST:$REMOTE_DIR

if [ $? -ne 0 ]; then
    echo "File copy failed. Check your SSH connection."
    exit 1
fi

# Restart Application
echo "Restarting application on remote server..."
ssh $REMOTE_USER@$REMOTE_HOST "cd $REMOTE_DIR && docker-compose down && docker-compose up --build -d"

if [ $? -ne 0 ]; then
    echo "Remote restart failed."
    exit 1
fi

echo "Deployment completed successfully!"
