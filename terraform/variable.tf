variable "aws_region" {
  description = "AWS region for EC2"
  type        = string
}

variable "instance_type" {
  description = "Instance type for Docker EC2"
  type        = string
}

variable "key_name" {
  description = "Existing AWS EC2 key pair name"
  type        = string
}

variable "my_public_ip" {
  description = "Public IP allowed to SSH into EC2"
  type        = string
}