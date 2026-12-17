# AWS EC2 Cloud Deployment Guide

This guide walks through deploying the **College Event Registration System** to an **AWS EC2 Ubuntu instance** using Docker Compose and Docker Hub images.

---

## 1. Launch an AWS EC2 Instance

1. Sign in to the **AWS Management Console** and open **EC2 -> Launch Instance**.
2. Configure the instance:
   - **Name**: `college-event-registration-server`
   - **AMI**: Ubuntu Server 24.04 LTS (or 22.04 LTS)
   - **Instance Type**: `t3.small` (recommended) or `t2.micro` (Free Tier)
   - **Key Pair**: Create or select a `.pem` SSH key pair (e.g., `college-events-key.pem`)
3. Configure **Security Group (Inbound Rules)**:
   - `SSH (TCP 22)`: Your IP (for admin access and Jenkins SSH)
   - `HTTP (TCP 80)`: `0.0.0.0/0` (Frontend public web app)
   - `Custom TCP (5000)`: `0.0.0.0/0` (Optional: direct backend API health checks)
4. Click **Launch Instance** and note the **Public IPv4 Address** (for example `13.201.xxx.xxx`).

---

## 2. Connect to EC2 and Install Docker

From your local terminal (replace `college-events-key.pem` and `<EC2_PUBLIC_IP>`):

```bash
chmod 400 college-events-key.pem
ssh -i college-events-key.pem ubuntu@<EC2_PUBLIC_IP>
```

On the EC2 instance, install Docker and Docker Compose (or run `deploy/ec2-setup.sh`):

```bash
sudo apt-get update -y
sudo apt-get install -y docker.io docker-compose-plugin
sudo usermod -aG docker ubuntu
newgrp docker
mkdir -p ~/college-events && cd ~/college-events
```

---

## 3. Configure Environment Variables on EC2

Create `/home/ubuntu/college-events/.env` with your production values:

```env
NODE_ENV=production
PORT=5000

# Option A: Containerized MongoDB (default with docker-compose.prod.yml)
MONGO_URI=mongodb://mongodb:27017/college_events

# Option B: MongoDB Atlas (uncomment and replace if using managed Atlas)
# MONGO_URI=mongodb+srv://<user>:<password>@cluster0.mongodb.net/college_events

JWT_SECRET=replace_with_a_long_random_64_char_secret
JWT_EXPIRES_IN=7d
CLIENT_URL=http://<EC2_PUBLIC_IP>

AUTO_SEED=true
ADMIN_NAME=Campus Administrator
ADMIN_EMAIL=admin@college.edu
ADMIN_PASSWORD=ChangeMeStrongAdminPass!

DOCKERHUB_USERNAME=<your_dockerhub_username>
IMAGE_TAG=latest
FRONTEND_PORT=80
```

> **Security Tip:** Never commit `.env` files to GitHub. Keep real secrets only on the EC2 server and Jenkins Credentials store.

---

## 4. Deploy Containers

Copy `docker-compose.prod.yml` to `~/college-events/` (automatically handled by Jenkins in CI/CD, or manually via `scp`):

```bash
scp -i college-events-key.pem docker-compose.prod.yml ubuntu@<EC2_PUBLIC_IP>:~/college-events/
```

On the EC2 server:

```bash
cd ~/college-events
docker compose -f docker-compose.prod.yml pull
docker compose -f docker-compose.prod.yml up -d
docker compose -f docker-compose.prod.yml ps
```

---

## 5. Verify Public Access

1. Check backend health:
   ```bash
   curl http://<EC2_PUBLIC_IP>:5000/api/health
   ```
   Expected output includes `"status":"ok"` and `"database":"connected"`.
2. Open the application in any browser:
   ```
   http://<EC2_PUBLIC_IP>
   ```
3. Log in with the configured Admin account (`ADMIN_EMAIL` / `ADMIN_PASSWORD`) or sign up as a new student!
