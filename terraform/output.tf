output "public_ip" {
  description = "Public IP of Docker build EC2"
  value       = aws_instance.docker_new.public_ip
}

output "instance_id" {
  description = "EC2 instance ID"
  value       = aws_instance.docker_new.id
}