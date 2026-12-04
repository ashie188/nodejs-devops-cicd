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
                    EC2_IP = sh(
                        script: 'cd terraform && terraform output -raw public_ip',
                        returnStdout: true
                    ).trim()

                    echo "EC2 IP: ${EC2_IP}"
                }
            }
        }

        stage('Configure Ansible Inventory') {
            steps {
                writeFile(
                    file: 'ansible/inventory.ini',
                    text: "[webservers]\ndocker-server ansible_host=${EC2_IP}\n"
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

        stage ('fetch code') {
            steps {
                git branch: 'main', url: 'https://github.com/ashie188/nodejs-devops-cicd'   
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


    }
}