# Jenkins CI/CD Pipeline Configuration Guide

The root [`Jenkinsfile`](../Jenkinsfile) automates testing, Docker image building, Docker Hub publishing, and AWS EC2 deployment on every push.

---

## 1. Prerequisites on Jenkins Server

Install the following on the Jenkins controller/agent:
- **Node.js 20+**
- **Docker Engine** (add `jenkins` user to the `docker` group: `sudo usermod -aG docker jenkins && sudo systemctl restart jenkins`)
- **Jenkins Plugins**:
  - *Pipeline*
  - *Git* & *GitHub Integration*
  - *Credentials Binding*
  - *SSH Agent* (`ssh-agent`)

---

## 2. Configure Jenkins Credentials & Environment Variables

Open **Manage Jenkins -> Credentials -> System -> Global credentials** and create:

1. **Docker Hub Credentials**:
   - Kind: *Username with password*
   - ID: `dockerhub-credentials`
   - Username / Password (or Docker Hub Personal Access Token)

2. **AWS EC2 SSH Key**:
   - Kind: *SSH Username with private key*
   - ID: `ec2-ssh-key`
   - Username: `ubuntu`
   - Private Key: Paste contents of your EC2 `.pem` file

Open **Manage Jenkins -> System -> Global properties -> Environment variables** and add:
- `DOCKERHUB_USERNAME` = your Docker Hub username
- `EC2_HOST` = your EC2 Public IPv4 address
- `EC2_USER` = `ubuntu`

---

## 3. Create the Pipeline Job

1. Click **New Item -> Pipeline** and name it `college-event-registration-cicd`.
2. Under **Build Triggers**, enable **GitHub hook trigger for GITScm polling** (optional, for automatic builds on `git push`).
3. Under **Pipeline**:
   - Definition: *Pipeline script from SCM*
   - SCM: *Git*
   - Repository URL: `https://github.com/<your-username>/<your-repo>.git`
   - Branch Specifier: `*/main`
   - Script Path: `Jenkinsfile`
4. Save and click **Build Now**.

---

## 4. Pipeline Execution Flow

1. **Checkout Source Code**: Pulls latest commit from GitHub.
2. **Install Dependencies**: Runs `npm ci` in `backend/` and `frontend/`.
3. **Run Automated Tests**: Runs Jest + Supertest (`npm test` in `backend/`). **If any test fails, the pipeline stops immediately and prevents building or deploying broken images.**
4. **Verify Frontend Build**: Runs `npm run build` in `frontend/` to catch build/JSX errors.
5. **Build Docker Images**: Builds both `college-events-backend` and `college-events-frontend` tagged with `${BUILD_NUMBER}` and `latest`.
6. **Push Docker Images to Docker Hub**: Authenticates with `dockerhub-credentials` and pushes images.
7. **Deploy to AWS EC2**: Uses SSH Agent to copy `docker-compose.prod.yml`, pull the newly pushed `${BUILD_NUMBER}` images on EC2, restart containers cleanly, and verify `http://localhost:5000/api/health`.
