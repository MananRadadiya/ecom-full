# GroceryHub — API Documentation

**Base URL**: `/api/v1`  
**Authentication**: httpOnly JWT cookies (set automatically on login/register)  
**Content-Type**: `application/json`

---

## Table of Contents

- [Authentication](#authentication)
- [Users](#users)
- [Products](#products)
- [Categories](#categories)
- [Cart](#cart)
- [Orders & Payments](#orders--payments)
- [Wishlist](#wishlist)
- [Inventory (Admin)](#inventory-admin)
- [Coupons (Admin)](#coupons-admin)
- [Offers (Admin)](#offers-admin)
- [Reviews](#reviews)
- [Settings (Admin)](#settings-admin)
- [Reports (Admin)](#reports-admin)
- [Health Check](#health-check)
- [Error Responses](#error-responses)

---

## Authentication

### POST `/auth/register`
Register a new customer account.

**Auth**: Public  
**Rate Limit**: 10 req/15min (authLimiter)

**Request Body**:
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "SecurePass@123",
  "mobile": "9876543210",
  "termsAccepted": true
}
```

**Response** (`201`):
```json
{
  "success": true,
  "data": { "id": 1, "name": "John Doe", "email": "john@example.com", "role": "customer", "status": "pending" },
  "message": "Account created successfully"
}
```

**Errors**: `400` validation, `409` duplicate email/mobile

---

### POST `/auth/login`
Login with email and password.

**Auth**: Public  
**Rate Limit**: 10 req/15min  

**Request Body**:
```json
{
  "email": "john@example.com",
  "password": "SecurePass@123",
  "rememberMe": false
}
```

**Response** (`200`): Returns user data, sets `accessToken` and `refreshToken` cookies.

**Errors**: `401` invalid credentials, `403` account deactivated

---

### POST `/auth/email-login`
Request OTP for email-based login.

**Auth**: Public  
**Rate Limit**: 5 req/hour (otpLimiter)

**Request Body**: `{ "email": "john@example.com" }`

---

### POST `/auth/mobile-login`
Request OTP for mobile-based login.

**Auth**: Public  
**Rate Limit**: 5 req/hour

**Request Body**: `{ "mobile": "9876543210" }`

---

### POST `/auth/verify-otp`
Verify OTP code.

**Auth**: Public  
**Rate Limit**: 10 req/15min

**Request Body**:
```json
{
  "email": "john@example.com",
  "otp": "123456",
  "purpose": "verify_email_login"
}
```
**Purpose values**: `verify_email`, `verify_mobile`, `verify_email_login`, `reset_password`

---

### POST `/auth/forgot-password`
Request password reset OTP.

**Auth**: Public  
**Rate Limit**: 5 req/hour

**Request Body**: `{ "email": "john@example.com" }`

---

### POST `/auth/reset-password`
Reset password using OTP.

**Auth**: Public  
**Rate Limit**: 10 req/15min

**Request Body**:
```json
{
  "email": "john@example.com",
  "otp": "123456",
  "newPassword": "NewSecurePass@123"
}
```

---

### POST `/auth/refresh`
Refresh access token using refresh cookie.

**Auth**: Public (requires refresh cookie)

---

### POST `/auth/logout`
Logout and clear all auth cookies.

**Auth**: Required

---

### GET `/auth/me`
Get current authenticated user.

**Auth**: Required

**Response** (`200`): Returns user profile data.

---

## Products

### GET `/products`
List products with filtering, sorting, and pagination.

**Auth**: Public

**Query Parameters**:
| Param | Type | Description |
|---|---|---|
| `page` | number | Page number (default: 1) |
| `limit` | number | Items per page (default: 20) |
| `category` | number | Filter by category ID |
| `brand` | number | Filter by brand ID |
| `search` | string | Search by name |
| `sort` | string | Sort field |
| `minPrice` | number | Min price filter |
| `maxPrice` | number | Max price filter |

---

### GET `/products/featured`
Get featured products.

**Auth**: Public

---

### GET `/products/best-sellers`
Get best-selling products.

**Auth**: Public

---

### GET `/products/new-arrivals`
Get recently added products.

**Auth**: Public

---

### GET `/products/:slug`
Get product by slug.

**Auth**: Public

---

### GET `/products/:id`
Get product by ID.

**Auth**: Public

---

### GET `/products/:slug/related`
Get related products.

**Auth**: Public

---

### POST `/products` (Admin)
Create a new product.

**Auth**: Admin

---

### PUT `/products/:id` (Admin)
Update a product.

**Auth**: Admin

---

### DELETE `/products/:id` (Admin)
Delete a product.

**Auth**: Admin

---

## Categories

### GET `/categories`
List all active categories (parents + subcategories).

**Auth**: Public

---

## Cart

### GET `/cart`
Get the current user's cart with items, summary, and pricing.

**Auth**: Required

**Response** (`200`):
```json
{
  "success": true,
  "data": {
    "_id": 1,
    "items": [...],
    "savedForLater": [...],
    "coupon": null,
    "summary": {
      "mrpTotal": 500,
      "baseSubtotal": 450,
      "productDiscount": 50,
      "offerDiscount": 0,
      "couponDiscount": 0,
      "delivery": 40,
      "finalTotal": 490
    }
  }
}
```

---

### GET `/cart/count`
Get the number of items in the cart.

**Auth**: Required

---

### POST `/cart/items`
Add an item to the cart.

**Auth**: Required

**Request Body**:
```json
{
  "productId": 10,
  "quantity": 2,
  "variantId": null
}
```

**Errors**: `404` product not found, `400` out of stock

---

### PUT `/cart/items/:itemId`
Update cart item quantity.

**Auth**: Required

**Request Body**: `{ "quantity": 3 }`

---

### DELETE `/cart/items/:itemId`
Remove an item from the cart.

**Auth**: Required

---

### DELETE `/cart`
Clear the entire cart.

**Auth**: Required

---

### POST `/cart/items/:itemId/save-for-later`
Save an item for later.

**Auth**: Required

---

### POST `/cart/coupon`
Apply a coupon code.

**Auth**: Required

**Request Body**: `{ "couponCode": "SAVE10" }`

---

### DELETE `/cart/coupon`
Remove applied coupon.

**Auth**: Required

---

### POST `/cart/offer`
Apply a specific offer.

**Auth**: Required

**Request Body**: `{ "offerId": 5 }`

---

## Orders & Payments

### POST `/orders`
Place a new order.

**Auth**: Required

**Request Body**:
```json
{
  "addressId": 1,
  "paymentMethod": "cod",
  "customerNote": "Leave at the door",
  "deliverySlotId": null,
  "expectedTotal": 490
}
```

**Errors**: `400` empty cart, invalid address, stock issues, total mismatch

---

### GET `/orders/my`
Get current user's orders.

**Auth**: Required

**Query**: `?page=1&limit=10&status=delivered`

---

### GET `/orders/my/:orderId`
Get a specific order by order ID.

**Auth**: Required

---

### PATCH `/orders/:id/cancel`
Cancel an order.

**Auth**: Required

**Request Body**: `{ "reason": "Changed my mind" }`

**Errors**: `400` non-cancellable status (out_for_delivery, delivered)

---

### POST `/orders/:id/payment`
Create a Razorpay payment order.

**Auth**: Required

**Response** (`200`):
```json
{
  "orderId": 1,
  "razorpayOrderId": "order_xxx",
  "amount": 49000,
  "currency": "INR",
  "keyId": "rzp_test_xxx"
}
```

---

### POST `/orders/payment/verify`
Verify Razorpay payment after completion.

**Auth**: Required

**Request Body**:
```json
{
  "orderId": 1,
  "razorpayOrderId": "order_xxx",
  "razorpayPaymentId": "pay_xxx",
  "razorpaySignature": "hex_signature"
}
```

---

### POST `/orders/webhook/razorpay`
Razorpay webhook endpoint for server-to-server payment notifications.

**Auth**: Razorpay signature verification

---

### GET `/orders` (Admin)
List all orders with pagination and filters.

**Auth**: Admin

---

### GET `/orders/pipeline` (Admin)
Get order counts grouped by status.

**Auth**: Admin

---

### GET `/orders/stats` (Admin)
Get dashboard statistics.

**Auth**: Admin

---

### PATCH `/orders/:id/status` (Admin)
Update order status.

**Auth**: Admin

**Request Body**: `{ "status": "packed", "message": "Ready to ship" }`

---

### GET `/orders/export` (Admin)
Export orders as CSV.

**Auth**: Admin

---

## Health Check

### GET `/api/health`
Application health check.

**Auth**: Public

**Response** (`200`):
```json
{
  "success": true,
  "message": "Grocery E-Commerce API is running",
  "environment": "production",
  "timestamp": "2026-08-20T12:00:00.000Z"
}
```

---

## Error Responses

All errors follow a consistent format:

```json
{
  "success": false,
  "message": "Human-readable error message",
  "errors": ["Optional array of validation errors"]
}
```

### HTTP Status Codes

| Code | Meaning |
|---|---|
| `200` | Success |
| `201` | Created |
| `400` | Bad Request (validation, business logic) |
| `401` | Unauthorized (not logged in, expired token) |
| `403` | Forbidden (insufficient permissions) |
| `404` | Not Found |
| `409` | Conflict (duplicate entry) |
| `429` | Too Many Requests (rate limited) |
| `500` | Internal Server Error |

### Rate Limits

| Endpoint Group | Limit | Window |
|---|---|---|
| Global | 5000 req | 15 minutes |
| Auth (login, register) | 10 req | 15 minutes |
| OTP (email-login, mobile-login, forgot-password) | 5 req | 1 hour |
