
# CloudPulse

Cloud-Native Application Monitoring Dashboard.

## Features
- Application health monitoring
- Server status information
- REST API endpoints
- Docker containerization
- GitHub Actions CI pipeline

## Technologies
- Node.js
- Express.js
- Docker
- GitHub
- GitHub Actions

## Installation

npm install

## Run Application

npm start

## Run Tests

npm test

## Docker Build

docker build -t cloudpulse:v1 .

## Docker Run

docker run -d -p 3000:3000 --name cloudpulse cloudpulse:v1

## Application URLs

Dashboard: http://localhost:3000

Health: http://localhost:3000/health

Status: http://localhost:3000/api/status
