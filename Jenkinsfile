pipeline {
    agent any

    environment {
        DOCKERHUB_USERNAME = "${env.DOCKERHUB_USERNAME ?: 'your_dockerhub_username'}"
        BACKEND_IMAGE      = "${DOCKERHUB_USERNAME}/college-events-backend"
        FRONTEND_IMAGE     = "${DOCKERHUB_USERNAME}/college-events-frontend"
        EC2_HOST           = "${env.EC2_HOST ?: 'your-ec2-public-ip'}"
        EC2_USER           = "${env.EC2_USER ?: 'ubuntu'}"
        EC2_APP_DIR        = "/home/ubuntu/college-events"
    }

    stages {
        stage('Checkout Source Code') {
            steps {
                checkout scm
            }
        }

        stage('Install Dependencies') {
            steps {
                dir('backend') {
                    sh 'npm ci'
                }
                dir('frontend') {
                    sh 'npm ci'
                }
            }
        }

        stage('Run Automated Tests (Jest + Supertest)') {
            steps {
                dir('backend') {
                    // Pipeline aborts automatically if any test fails
                    sh 'npm test'
                }
            }
        }

        stage('Verify Frontend Build') {
            steps {
                dir('frontend') {
                    sh 'npm run build'
                }
            }
        }

        stage('Build Docker Images') {
            steps {
                sh """
                    docker build -t ${BACKEND_IMAGE}:${BUILD_NUMBER} -t ${BACKEND_IMAGE}:latest ./backend
                    docker build -t ${FRONTEND_IMAGE}:${BUILD_NUMBER} -t ${FRONTEND_IMAGE}:latest ./frontend
                """
            }
        }

        stage('Push Docker Images to Docker Hub') {
            steps {
                withCredentials([usernamePassword(
                    credentialsId: 'dockerhub-credentials',
                    usernameVariable: 'DOCKER_USER',
                    passwordVariable: 'DOCKER_PASS'
                )]) {
                    sh '''
                        echo "$DOCKER_PASS" | docker login -u "$DOCKER_USER" --password-stdin
                        docker push ${BACKEND_IMAGE}:${BUILD_NUMBER}
                        docker push ${BACKEND_IMAGE}:latest
                        docker push ${FRONTEND_IMAGE}:${BUILD_NUMBER}
                        docker push ${FRONTEND_IMAGE}:latest
                    '''
                }
            }
        }

        stage('Deploy to AWS EC2') {
            steps {
                sshagent(credentials: ['ec2-ssh-key']) {
                    sh """
                        scp -o StrictHostKeyChecking=no docker-compose.prod.yml ${EC2_USER}@${EC2_HOST}:${EC2_APP_DIR}/docker-compose.prod.yml
                        ssh -o StrictHostKeyChecking=no ${EC2_USER}@${EC2_HOST} '
                            cd ${EC2_APP_DIR} &&
                            export IMAGE_TAG=${BUILD_NUMBER} &&
                            docker compose -f docker-compose.prod.yml pull &&
                            docker compose -f docker-compose.prod.yml up -d --remove-orphans &&
                            docker image prune -f &&
                            sleep 5 &&
                            curl -sf http://localhost:5000/api/health
                        '
                    """
                }
            }
        }
    }

    post {
        always {
            sh 'docker logout || true'
        }
        success {
            echo "Pipeline #${BUILD_NUMBER} succeeded: Tests passed, Docker images pushed, and app deployed to AWS EC2."
        }
        failure {
            echo "Pipeline #${BUILD_NUMBER} failed. Deployment aborted."
        }
    }
}
