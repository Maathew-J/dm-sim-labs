
pipeline {
  agent any

  environment {
    APP_DIR = '/var/lib/jenkins/workspace/DM-Sim-Labs-Deployment'
    ENV_FILE = '/etc/dm-sim-labs/.env'
    IMAGE_NAME = 'dm-sim-labs'
  }

  stages {
    stage('Install and Test') {
      steps {
        sh 'npm ci'
        sh 'npm --prefix client ci'
        sh 'npm test'
        sh 'npm run build:frontend'
      }
    }

    stage('Build Docker Image') {
      steps {
        sh '''
          docker build -t ${IMAGE_NAME}:${BUILD_NUMBER} .
        '''
      }
    }

    stage('Deploy to EC2') {
      steps {
        sh '''
          set -eu

          cd "$APP_DIR"

          sed -i "s/^IMAGE=.*/IMAGE=${IMAGE_NAME}:${BUILD_NUMBER}/" "$ENV_FILE"

          docker compose --env-file "$ENV_FILE" up -d --no-build

          echo "Waiting for application health..."

          for i in $(seq 1 30); do
            if curl -fsS http://localhost:5000/health; then
              echo "Deployment successful!"
              exit 0
            fi
            sleep 5
          done

          echo "Health check failed!"
          exit 1
        '''
      }
    }
  }
}
