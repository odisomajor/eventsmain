# Configuration
$REMOTE_USER = "root"
$REMOTE_HOST = "24.199.121.161"
$REMOTE_DIR = "/app/events2"

# Build Project
Write-Host "Building project locally..."
npm run build

if ($LASTEXITCODE -ne 0) {
    Write-Error "Build failed. Aborting deployment."
    exit 1
}

# Create remote directory if not exists
Write-Host "Creating remote directory..."
ssh -i ./id_rsa -o StrictHostKeyChecking=no $REMOTE_USER@$REMOTE_HOST "mkdir -p $REMOTE_DIR"

# Copy files
Write-Host "Copying files to remote server..."
# We use scp to copy the dist folders and config files
scp -i ./id_rsa -o StrictHostKeyChecking=no -r dist dist-server package.json package-lock.json Dockerfile docker-compose.yml .env ${REMOTE_USER}@${REMOTE_HOST}:${REMOTE_DIR}

if ($LASTEXITCODE -ne 0) {
    Write-Error "File copy failed. Check your SSH connection."
    exit 1
}

# Restart Application
Write-Host "Restarting application on remote server..."
ssh -i ./id_rsa -o StrictHostKeyChecking=no $REMOTE_USER@$REMOTE_HOST "cd $REMOTE_DIR && docker-compose down && docker-compose up --build -d"

if ($LASTEXITCODE -ne 0) {
    Write-Error "Remote restart failed."
    exit 1
}

Write-Host "Deployment completed successfully!"
