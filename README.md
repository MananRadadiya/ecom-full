# Grocery E-Commerce Platform

A full-stack grocery e-commerce platform with three applications:

| Application | Technology | Port | Description |
|---|---|---|---|
| **Customer Website** | Next.js 15 (App Router) | 3000 | Customer-facing storefront |
| **Backend API** | Express.js 5 + MySQL (mysql2) | 5000 | REST API server |
| **Admin Dashboard** | React 19 + Vite | 5173 | Administration panel |

## Prerequisites

- Node.js >= 18.0.0
- MySQL >= 8.0 (running locally or cloud DB)
- npm >= 9.0.0

## Quick Start

### 1. Clone and install dependencies

```bash
# Backend
cd backend && npm install

# Frontend (Customer)
cd frontend && npm install

# Admin Dashboard
cd admin && npm install
```

### 2. Configure environment variables

```bash
# Copy the example env file
cp backend/.env.example backend/.env

# Edit with your configuration
# - MySQL Database URI and Credentials
# - JWT secrets
# - SMTP settings
# - Razorpay keys
# - Cloudinary and Gemini keys

### 3. Initialize Database
```bash
# In the backend directory, run migrations to create tables
npm run migrate

# Optional: Seed with demo data
npm run seed
```

### 4. Start all applications

```bash
# Terminal 1 - Backend API
cd backend && npm run dev

# Terminal 2 - Customer Frontend
cd frontend && npm run dev

# Terminal 3 - Admin Dashboard
cd admin && npm run dev
```

### 4. Access the applications

- **Customer Website:** http://localhost:3000
- **Backend API:** http://localhost:5000/api/v1
- **Admin Dashboard:** http://localhost:5173

## Project Structure

```
ecommerce-eg/
├── backend/          # Express.js REST API
├── frontend/         # Next.js 15 Customer Website
├── admin/            # React 19 Admin Dashboard
├── docker-compose.yml
└── README.md
```

## Architecture

GroceryHub uses a standard 3-tier e-commerce architecture:
- **Frontend** (Next.js) handles SEO-friendly customer interactions with SSR/App Router capabilities.
- **Admin** (Vite+React) handles SPA-based management tools with AI-assisted insights.
- **Backend** (Express) implements a modular controller-service-model pattern with secure transactions.
- **Database** (MySQL) uses strict foreign keys, indexing, and `FOR UPDATE` row locks to ensure transaction safety during checkouts and inventory updates.

## API Documentation

Base URL: `http://localhost:5000/api/v1`

Health Check: `GET /api/health`

## License

Private - All rights reserved.
