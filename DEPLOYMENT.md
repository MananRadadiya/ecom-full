# GroceryHub — Deployment Guide

## Prerequisites

| Requirement | Version | Notes |
|---|---|---|
| Node.js | 22+ | LTS recommended |
| MySQL | 8.0+ | InnoDB engine required |
| Docker | 24+ | Optional, for containerized deployment |
| Docker Compose | 2.20+ | Optional |
| Git | 2.x | For cloning the repository |

---

## Quick Start (Docker)

```bash
# 1. Clone the repository
git clone <repo-url> groceryhub
cd groceryhub

# 2. Copy and configure environment variables
cp backend/.env.production.example .env
# Edit .env with your production values (see Environment Variables below)

# 3. Build and start all services
docker compose up -d --build

# 4. Run database migrations
docker exec groceryhub-backend node src/scripts/migrate.js

# 5. (Optional) Seed initial data
docker exec groceryhub-backend node src/scripts/seed.js

# 6. Verify health
curl http://localhost:5000/api/health
```

---

## Environment Variables

### Required Variables

| Variable | Description | Example |
|---|---|---|
| `DB_PASSWORD` | MySQL root password | `StrongPassword123!` |
| `DB_NAME` | Database name | `grocery_ecommerce` |
| `JWT_ACCESS_SECRET` | JWT access token secret (min 16 chars) | Generate with `node -e "console.log(require('crypto').randomBytes(48).toString('base64'))"` |
| `JWT_REFRESH_SECRET` | JWT refresh token secret (min 16 chars) | Generate with crypto |
| `CORS_ORIGINS` | Comma-separated allowed origins | `https://store.example.com,https://admin.example.com` |
| `COOKIE_DOMAIN` | Cookie domain | `example.com` |
| `RAZORPAY_KEY_ID` | Razorpay API key | `rzp_live_xxx` |
| `RAZORPAY_KEY_SECRET` | Razorpay API secret | |
| `SMTP_USER` | SMTP email address | |
| `SMTP_PASS` | SMTP password/app password | |
| `FRONTEND_URL` | Customer-facing URL | `https://store.example.com` |
| `ADMIN_URL` | Admin panel URL | `https://admin.example.com` |

### Optional Variables

| Variable | Default | Description |
|---|---|---|
| `PORT` | `5000` | Backend API port |
| `DB_HOST` | `localhost` | MySQL host (use `mysql` in Docker) |
| `DB_PORT` | `3306` | MySQL port |
| `JWT_ACCESS_EXPIRY` | `15m` | Access token lifetime |
| `JWT_REFRESH_EXPIRY` | `7d` | Refresh token lifetime |
| `COOKIE_SECURE` | `true` | Set to `true` in production (HTTPS) |
| `MAX_FILE_SIZE` | `5242880` | Max upload size in bytes (5MB) |

---

## Database Setup

### Migrations

```bash
# Run the full migration (creates all tables)
cd backend
node src/scripts/migrate.js

# This will:
# 1. Drop and recreate the database (DESTRUCTIVE in dev)
# 2. Create all tables with proper FK constraints and indexes
```

> **⚠ WARNING**: The migrate script drops and recreates the entire database. In production, run this only on initial setup. For schema changes, write incremental migration SQL files.

### Seed Data (Optional)

```bash
node src/scripts/seed.js
```

Creates sample data including:
- Admin users (admin@groceryhub.com / Admin@1234)
- Sample customers, products, categories, orders
- Inventory records

---

## Manual Deployment (Without Docker)

### Backend

```bash
cd backend
npm ci --omit=dev
cp .env.production.example .env
# Edit .env with production values

# Run migrations
node src/scripts/migrate.js

# Start with PM2 (recommended)
npm install -g pm2
pm2 start server.js --name groceryhub-api -i max

# Or start directly
NODE_ENV=production node server.js
```

### Frontend (Next.js)

```bash
cd frontend
npm ci

# Create .env.local with production values
echo "NEXT_PUBLIC_API_URL=https://api.example.com/api/v1" > .env.local
echo "NEXT_PUBLIC_APP_URL=https://store.example.com" >> .env.local
echo "NEXT_PUBLIC_RAZORPAY_KEY_ID=rzp_live_xxx" >> .env.local
echo "NEXT_PUBLIC_USE_MOCK=false" >> .env.local

npm run build
npm start
```

### Admin Panel (Vite)

```bash
cd admin
npm ci

# Build with production API URL
VITE_API_URL=https://api.example.com/api/v1 npm run build

# Serve with nginx, caddy, or any static file server
# Point to the dist/ directory
```

---

## Health Verification

```bash
# Backend health
curl http://localhost:5000/api/health
# Expected: { "success": true, "message": "Grocery E-Commerce API is running", ... }

# Frontend
curl -I http://localhost:3000
# Expected: HTTP/2 200

# Admin
curl -I http://localhost:5173
# Expected: HTTP/2 200
```

---

## Rollback Procedure

### Docker Rollback

```bash
# Stop current containers
docker compose down

# Revert to previous image tag
docker compose up -d --no-build  # uses previously built images

# Or pull specific version
docker compose pull
docker compose up -d
```

### Manual Rollback

```bash
# Revert to previous git commit
git checkout <previous-commit>

# Reinstall dependencies
cd backend && npm ci --omit=dev
cd ../frontend && npm ci && npm run build
cd ../admin && npm ci && npm run build

# Restart services
pm2 restart groceryhub-api
```

### Database Rollback

> **⚠ CRITICAL**: Always backup the database before deployments.

```bash
# Backup before deployment
mysqldump -u root -p grocery_ecommerce > backup_$(date +%Y%m%d_%H%M%S).sql

# Restore from backup
mysql -u root -p grocery_ecommerce < backup_20260820_120000.sql
```

---

## Logs

### Docker

```bash
# All services
docker compose logs -f

# Specific service
docker compose logs -f backend
docker compose logs -f frontend

# Last 100 lines
docker compose logs --tail 100 backend
```

### PM2

```bash
pm2 logs groceryhub-api
pm2 logs groceryhub-api --lines 100
```

### Application Logs

- **Backend**: Uses `morgan` for HTTP request logging
  - Development: `dev` format (colored, concise)
  - Production: `combined` format (Apache-style)
- **Errors**: Logged to stderr, only 5xx errors logged in production

---

## Common Deployment Failures

### 1. Database Connection Refused

```
Error: ECONNREFUSED 127.0.0.1:3306
```
**Fix**: Ensure MySQL is running. In Docker, the backend depends on MySQL health check. Check `DB_HOST` is set correctly (`mysql` in Docker, `localhost` for manual).

### 2. JWT Secret Too Short

```
Error: JWT_ACCESS_SECRET must be at least 16 characters
```
**Fix**: Generate proper secrets using `node -e "console.log(require('crypto').randomBytes(48).toString('base64'))"`.

### 3. CORS Errors in Browser

**Fix**: Ensure `CORS_ORIGINS` includes the exact frontend and admin URLs (including protocol, no trailing slash).

### 4. Cookies Not Being Set

**Fix**: 
- Set `COOKIE_SECURE=true` when using HTTPS
- Set `COOKIE_DOMAIN` to your domain (e.g., `example.com`)
- Ensure `sameSite` policy matches your deployment (cross-origin vs same-origin)

### 5. Razorpay Payments Failing

**Fix**:
- Ensure `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` are set
- Use test keys (`rzp_test_`) for staging, live keys (`rzp_live_`) for production
- Configure webhook URL in Razorpay dashboard: `https://api.example.com/api/v1/orders/webhook/razorpay`

### 6. Frontend Build Fails

```
Error: NEXT_PUBLIC_API_URL is not defined
```
**Fix**: Create `.env.local` or pass build args in Docker.

### 7. File Upload 413 Error

**Fix**: If using nginx as reverse proxy, increase `client_max_body_size`:
```nginx
client_max_body_size 10M;
```

---

## Production Checklist

- [ ] All environment variables configured
- [ ] `NODE_ENV=production`
- [ ] `COOKIE_SECURE=true`
- [ ] JWT secrets are strong (48+ bytes, randomly generated)
- [ ] Database backed up
- [ ] Migrations run successfully
- [ ] Health check returns 200
- [ ] CORS origins match production URLs
- [ ] Razorpay webhook configured
- [ ] SMTP credentials valid
- [ ] SSL/TLS configured (HTTPS)
- [ ] Firewall rules set (only expose 80/443)
