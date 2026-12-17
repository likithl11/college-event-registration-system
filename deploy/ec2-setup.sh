#!/usr/bin/env bash
set -euo pipefail

# Bootstrap Docker Engine and Docker Compose plugin on Ubuntu AWS EC2
echo "Updating apt packages..."
sudo apt-get update -y
sudo apt-get install -y ca-certificates curl gnupg

echo "Adding Docker GPG key and repository..."
sudo install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg
sudo chmod a+r /etc/apt/keyrings/docker.gpg

echo \
  "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu \
  $(. /etc/os-release && echo "$VERSION_CODENAME") stable" | \
  sudo tee /etc/apt/sources.list.d/docker.list > /dev/null

echo "Installing Docker Engine and Compose plugin..."
sudo apt-get update -y
sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin

sudo usermod -aG docker "$USER"
mkdir -p "$HOME/college-events"

echo "Docker setup complete! Log out and log back in (or run 'newgrp docker') before running docker commands."
