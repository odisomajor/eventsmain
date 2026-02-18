# Deploy Script

This script helps you deploy your application to your DigitalOcean droplet.

## Prerequisites

1.  **Git Bash** or **PowerShell** (Windows) / Terminal (Mac/Linux).
2.  **SSH Access**: You must be able to SSH into your server (e.g., `ssh root@24.199.121.161`).
3.  **Docker & Docker Compose**: Must be installed on the remote server.

## Instructions

1.  Open PowerShell in this directory.
2.  Run the deployment script:
    ```powershell
    ./deploy.ps1
    ```
3.  The script will:
    *   Build the project locally.
    *   Copy the necessary files to the server using `scp`.
    *   SSH into the server and restart the Docker container.

## Troubleshooting

*   **Permission Denied**: Make sure your SSH key is added to the ssh-agent or specify the key path in the script.
*   **Docker not found**: Ensure Docker is installed on the remote server.
    *   On Ubuntu: `apt update && apt install docker.io docker-compose -y`
