pipeline {
  agent any

  parameters {
    string(name: 'IMAGE_REPO', defaultValue: 'your-dockerhub-user/dm-sim-labs', description: 'Docker image repository')
    booleanParam(name: 'PUBLISH_IMAGE', defaultValue: false, description: 'Push the built image to the configured registry')
    string(name: 'EC2_HOST', defaultValue: '', description: 'Optional EC2 public DNS/IP for deployment')
    string(name: 'EC2_USER', defaultValue: 'ubuntu', description: 'SSH user on the EC2 instance')
    string(name: 'EC2_DEPLOY_PATH', defaultValue: '/opt/dm-sim-labs', description: 'Directory containing the EC2 .env')
    string(name: 'EC2_SSH_CREDENTIALS', defaultValue: 'aws-ec2-deploy-key', description: 'Jenkins SSH credential ID')
  }

  stages {
    stage('Install and test') {
      steps {
        sh 'npm ci'
        sh 'npm --prefix client ci'
        sh 'npm test'
        sh 'npm run build:frontend'
      }
    }

    stage('Build container') {
      steps {
        sh 'docker build -t dm-sim-labs:${BUILD_NUMBER} .'
      }
    }

    stage('Publish image') {
      when {
        expression { params.PUBLISH_IMAGE }
      }
      steps {
        withCredentials([usernamePassword(
          credentialsId: 'docker-registry',
          usernameVariable: 'REGISTRY_USERNAME',
          passwordVariable: 'REGISTRY_PASSWORD'
        )]) {
          sh '''
            printf '%s' "$REGISTRY_PASSWORD" | docker login -u "$REGISTRY_USERNAME" --password-stdin
            docker tag "dm-sim-labs:${BUILD_NUMBER}" "${IMAGE_REPO}:${BUILD_NUMBER}"
            docker push "${IMAGE_REPO}:${BUILD_NUMBER}"
            docker logout
          '''
        }
      }
    }

    stage('Deploy to EC2') {
      when {
        expression { params.PUBLISH_IMAGE && params.EC2_HOST?.trim() }
      }
      steps {
        sshagent(credentials: [params.EC2_SSH_CREDENTIALS]) {
          sh '''
            ssh -o StrictHostKeyChecking=yes "$EC2_USER@$EC2_HOST" "mkdir -p '$EC2_DEPLOY_PATH'"
            scp -o StrictHostKeyChecking=yes docker-compose.yml "$EC2_USER@$EC2_HOST:$EC2_DEPLOY_PATH/docker-compose.yml"
            ssh -o StrictHostKeyChecking=yes "$EC2_USER@$EC2_HOST" \
              "cd '$EC2_DEPLOY_PATH' && IMAGE='$IMAGE_REPO:$BUILD_NUMBER' docker compose pull && IMAGE='$IMAGE_REPO:$BUILD_NUMBER' docker compose up -d --no-build"
          '''
        }
      }
    }
  }
}
