# HustleHub+ – Freelance Marketplace Platform

A secure full-stack freelance marketplace designed to connect freelancers with clients, allowing freelancers to advertise services and clients to browse and book available services. The platform also incorporates transaction tracking, income management and estimated tax calculations.

## Overview

HustleHub+ is a web-based marketplace application developed to provide a centralised platform for freelance service management and bookings. The system supports three user roles: Clients, Freelancers and Administrators, each with different permissions and functionality.

Beyond standard marketplace features, the application introduces financial tracking capabilities, allowing freelancers to monitor income generated through bookings and view estimated tax obligations.

Security is a core consideration throughout the application, with particular attention given to authentication, authorisation, input validation, API protection and secure handling of user information.

## Key Features

- **User Authentication:** Secure registration and login using password hashing and JSON Web Tokens (JWT).
- **Role-Based Access Control:** Separate permissions for Clients, Freelancers and Administrators.
- **Freelancer Management:** Create, update, view and manage freelance service listings (gigs).
- **Gig Discovery:** Browse available freelance services.
- **Booking Management:** Allow clients to book services and freelancers to manage their bookings.
- **Transaction Tracking:** Automatically generate transaction records for simulated bookings.
- **Income Tracking:** Calculate and display freelancer earnings generated through bookings.
- **Tax Estimation:** Estimate tax obligations based on recorded freelancer income.
- **Financial Dashboard:** Present relevant income and estimated tax information through summaries and visualisations.
- **API Security:** Implement JWT-protected endpoints, input validation, sanitisation and access restrictions.
- **Security Controls:** Apply rate limiting and HTTP security headers, including Content Security Policy (CSP).
- **Logging:** Capture important system events, including authentication attempts, bookings, transactions and errors.
- **Automated Testing:** Backend, frontend and API endpoint testing.
- **Containerisation:** Docker and Docker Compose for running the application stack.

## Technology Stack

| Category | Technologies |
|---|---|
| Backend | Node.js, Express.js |
| Frontend | React |
| Database | MongoDB |
| Authentication | JSON Web Tokens (JWT), Password Hashing |
| API | RESTful API, JSON |
| Security | Input Validation, Sanitisation, Rate Limiting, Helmet, CSP |
| Testing | Postman, Newman, Frontend Unit Testing |
| DevOps | GitHub Actions, CI/CD |
| Containerisation | Docker, Docker Compose |
| Version Control | Git, GitHub |

## Architecture

The application follows the MERN stack architecture:

- **MongoDB:** Handles persistent storage of users, gigs, bookings and financial transaction records.
- **Express.js:** Provides the backend application framework and REST API endpoints.
- **React:** Provides the user-facing interface and communicates with the backend API.
- **Node.js:** Provides the server-side JavaScript runtime.

The system is developed incrementally, progressing from secure backend foundations to full-stack marketplace functionality and finally to DevSecOps integration.

## Security Implementation

Security is integrated throughout the application to protect user accounts, financial information and marketplace operations.

Key security considerations include:

- Password hashing to prevent plaintext password storage.
- JWT authentication to identify and authenticate users across protected API requests.
- Role-based authorisation to restrict access according to user permissions.
- Input validation and sanitisation to reduce injection and cross-site scripting risks.
- Rate limiting to protect sensitive endpoints against excessive requests.
- Security headers and Content Security Policy to mitigate common web vulnerabilities.
- Controlled error handling to avoid exposing sensitive internal application details.

## Testing & DevSecOps

The project incorporates automated testing and deployment practices to improve application reliability and security.

- **Postman:** API endpoint testing, including authentication, marketplace operations and error scenarios.
- **Newman:** Automated execution of Postman collections.
- **Frontend Testing:** Automated tests covering component rendering and user interactions.
- **GitHub Actions:** CI/CD pipeline for dependency installation, automated testing, security checks and application builds.
- **Static Code Analysis:** Automated code quality and security analysis.
- **Docker:** Containerisation of the backend and frontend applications.
- **Docker Compose:** Orchestration of the application services.

## Running the Project

### Prerequisites

- Node.js and npm
- MongoDB
- Docker Desktop (for containerised deployment)
- Git

### Installation

1. Clone the repository:

   ```bash
   git clone https://github.com/YOUR_USERNAME/YOUR_REPOSITORY.git
   ```

2. Install backend dependencies:

   ```bash
   cd backend
   npm install
   ```

3. Install frontend dependencies:

   ```bash
   cd ../frontend
   npm install
   ```

4. Configure the required environment variables, including database connection details and JWT secrets.

5. Start the backend and frontend using their respective development commands.

### Docker Deployment

If Docker Compose configuration is available:

```bash
docker compose up --build
```

## Project Context

**Institution:** The Independent Institute of Education (IIE)  
**Modules:** Information Systems 3D (INSY7314) and Application Development Security (APDS7311)  
**Project Type:** Group Project  
**Year:** 2026

## Author

Developed as part of a third-year software development project, focusing on full-stack application development, backend engineering, API security, financial functionality and DevSecOps practices.
