# Cloud Native E-Commerce Platform

A production-ready microservices-based e-commerce platform built with Node.js, React.js, and MongoDB.

## 🏗️ Architecture

### Microservices
- **API Gateway** (Port 3000) - Central entry point and request routing
- **User Service** (Port 3001) - Authentication and user management
- **Product Service** (Port 3002) - Product catalog and inventory
- **Order Service** (Port 3003) - Order processing and history
- **Frontend** (Port 3004) - React.js web application

### Technology Stack
- **Frontend**: React 18.x + Tailwind CSS + Axios
- **Backend**: Node.js 18.x + Express.js 4.x
- **Database**: MongoDB 6.x with separate databases per service
- **Authentication**: JWT with bcryptjs
- **Validation**: Joi for input validation
- **Logging**: Winston for structured logging

## 🚀 Quick Start

### Prerequisites
- Node.js 18.x or higher
- MongoDB 6.x
- Git

### Installation

1. **Clone the repository**
   ```bash
   git clone <your-repo-url>
   cd cloud-native-e-commerce-platform
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env
   # Edit .env with your configuration
   ```

4. **Start MongoDB**
   ```bash
   # Using MongoDB service
   mongod

   # Or using Docker
   docker run -d -p 27017:27017 --name mongodb mongo:6.0
   ```

5. **Run all services**
   ```bash
   npm run dev
   ```

### Individual Service Commands

```bash
# Start API Gateway
npm run start:gateway

# Start User Service
npm run start:user

# Start Product Service
npm run start:product

# Start Order Service
npm run start:order

# Start Frontend
npm run start:frontend
```

## 📁 Project Structure

```
Cloud-Native-E-Commerce-Platform/
├── services/
│   ├── api-gateway/          # API Gateway service
│   ├── user-service/         # User authentication service
│   ├── product-service/      # Product catalog service
│   └── order-service/        # Order management service
├── frontend/                 # React.js frontend application
├── shared/                   # Shared utilities and validators
├── docs/                     # API documentation and guides
└── README.md
```

## 🔧 Services Overview

### User Service Endpoints
- `POST /auth/register` - User registration
- `POST /auth/login` - User login
- `GET /auth/profile` - Get user profile (protected)
- `PUT /auth/profile` - Update user profile (protected)

### Product Service Endpoints
- `GET /products` - Get all products (with pagination, filters)
- `GET /products/:id` - Get product by ID
- `POST /products` - Create product (admin)
- `PUT /products/:id` - Update product (admin)
- `DELETE /products/:id` - Delete product (admin)

### Order Service Endpoints
- `POST /orders` - Create new order (protected)
- `GET /orders` - Get user orders (protected)
- `GET /orders/:id` - Get specific order (protected)
- `PUT /orders/:id/status` - Update order status (admin)

## 🔐 Authentication

The platform uses JWT-based authentication with:
- **Access Tokens**: Short-lived (15 minutes)
- **Refresh Tokens**: Long-lived (7 days)
- **Password Hashing**: bcryptjs with 12 salt rounds

## 🧪 API Testing

Import the Postman collection from `docs/postman/` to test all API endpoints.

## 🐳 Docker Support

Each service includes a Dockerfile for containerization:

```bash
# Build and run with Docker Compose
docker-compose up --build
```

## 🚀 Deployment

The project is designed for cloud-native deployment with:
- Docker containerization
- Kubernetes manifests
- CI/CD pipeline configuration
- Environment-based configuration

## 📝 License

This project is licensed under the MIT License.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

---

Built with ❤️ for modern e-commerce solutions