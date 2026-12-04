pipeline {
    agent any

    stages {
        stage('Terraform') {
      steps {
        withCredentials([
            string(credentialsId: 'aws-access-key-id', variable: 'AWS_ACCESS_KEY_ID'),
            string(credentialsId: 'aws-secret-access-key', variable: 'AWS_SECRET_ACCESS_KEY')
        ]) {
          dir('terraform') {
            sh 'terraform init'
            sh 'terraform apply -auto-approve'
          }
        }
      }
        }

        stage('Get EC2 IP') {
      steps {
        script {
          env.EC2_IP = sh(
                        script: 'cd terraform && terraform output -raw public_ip',
                        returnStdout: true
                    ).trim()

          echo "EC2 IP: ${env.EC2_IP}"
        }
      }
        }

        stage('Configure Ansible Inventory') {
      steps {
        writeFile(
                    file: 'ansible/inventory.ini',
                    text: "[webservers]\ndocker-server ansible_host=${env.EC2_IP}\n"
                )
      }
        }

        stage('Ansible') {
      steps {
        sshagent(credentials: ['ec2-ssh-key']) {
          dir('ansible') {
            sh 'ansible-playbook -i inventory.ini playbook.yaml'
          }
        }
      }
        }

        stage('Build the Code') {
      steps {
        dir('app') {
            sh 'npm ci'
            sh 'node --check server.js'
        }
      }
        }

        stage('Copy Application Files') {
      steps {
        sshagent(credentials: ['ec2-ssh-key']) {
            sh '''
                ssh ec2-user@$EC2_IP "mkdir -p /home/ec2-user/nodejs-app"

                scp -r app ec2-user@$EC2_IP:/home/ec2-user/nodejs-app/
                scp Dockerfile ec2-user@$EC2_IP:/home/ec2-user/nodejs-app/
            '''
        }
      }
        }

        stage('Docker Build Image') {
      steps {
        sshagent(credentials: ['ec2-ssh-key']) {
            sh 'ssh ec2-user@$EC2_IP "cd /home/ec2-user/nodejs-app && docker build -t ashie188/myapp:latest ."'
        }
      }
        }

        stage('Docker Hub Push') {
      steps {
        withCredentials([
            usernamePassword(
                credentialsId: 'dockerhub-credentials',
                usernameVariable: 'DOCKERHUB_USERNAME',
                passwordVariable: 'DOCKERHUB_PASSWORD'
            )
        ]) {
            sshagent(credentials: ['ec2-ssh-key']) {
                sh '''
                    echo "$DOCKERHUB_PASSWORD" | ssh ec2-user@$EC2_IP \
                    "docker login -u '$DOCKERHUB_USERNAME' --password-stdin"

                    ssh ec2-user@$EC2_IP \
                    "docker push '$DOCKERHUB_USERNAME/myapp:latest'"
                '''
            }
        }
      }
        }

    stage('Create Kubernetes EKS Cluster') {
      steps {
        withCredentials([
            string(credentialsId: 'aws-access-key-id', variable: 'AWS_ACCESS_KEY_ID'),
            string(credentialsId: 'aws-secret-access-key', variable: 'AWS_SECRET_ACCESS_KEY')
        ]) {
            withEnv(['AWS_DEFAULT_REGION=us-east-1']) {
                dir('terraform/eks') {
              sh '''
                        terraform init
                        terraform validate
                        terraform plan -out=tfplan
                        terraform apply -auto-approve tfplan
                    '''
                }
            }
        }
      }
    }

    stage('Configure EKS Access') {
      steps {
        withCredentials([
            string(credentialsId: 'aws-access-key-id', variable: 'AWS_ACCESS_KEY_ID'),
            string(credentialsId: 'aws-secret-access-key', variable: 'AWS_SECRET_ACCESS_KEY')
        ]) {
            withEnv(['AWS_DEFAULT_REGION=us-east-1']) {
                sh '''
                    aws eks update-kubeconfig \
                        --region us-east-1 \
                        --name nodejs-eks-cluster

                    kubectl config current-context
                    kubectl get nodes
                '''
            }
        }
      }
    }

        stage('Deploy Application to EKS') {
      steps {
        withCredentials([
                    string(credentialsId: 'aws-access-key-id', variable: 'AWS_ACCESS_KEY_ID'),
                    string(credentialsId: 'aws-secret-access-key', variable: 'AWS_SECRET_ACCESS_KEY')
                ]) {
          withEnv(['AWS_DEFAULT_REGION=us-east-1']) {
            sh '''
                            kubectl apply -f kubernetes/namespace.yaml
                            kubectl apply -f kubernetes/deployment.yaml
                            kubectl apply -f kubernetes/service.yaml

                            kubectl rollout status deployment/nodejs-app \
                                -n nodejs-app \
                                --timeout=300s

                            kubectl get pods -n nodejs-app
                            kubectl get services -n nodejs-app
                        '''
          }
        }
      }
        }
    }
}
