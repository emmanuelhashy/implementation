# UCP-Compliant Node.js Backend

A production-ready [Universal Commerce Protocol (UCP)](https://ucp.dev) compliant backend implementing **Checkout** and **Order** capabilities.

## Features

- ✅ **UCP Discovery** - `.well-known/ucp` endpoint for capability discovery
- ✅ **Checkout Sessions** - Create, update cart, and complete checkouts
- ✅ **Order Management** - Track order lifecycle and handle cancellations
- ✅ **Mock Product Catalog** - 5 sample products for testing
- ✅ **TypeScript** - Full type safety with `@ucp-js/sdk`
- ✅ **Zod Validation** - Request/response validation

## Quick Start

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build && npm start
```

Server runs at `http://localhost:3000`

## API Endpoints

### Discovery
```bash
GET /.well-known/ucp  # Returns UCP business profile
```

### Checkout
```bash
POST /checkout/sessions           # Create session
GET  /checkout/sessions/:id       # Get session
POST /checkout/sessions/:id/cart  # Update cart
POST /checkout/sessions/:id/address # Set shipping
POST /checkout/sessions/:id/complete # Complete checkout
POST /checkout/sessions/:id/cancel # Cancel session
```

### Orders
```bash
GET  /orders              # List all orders
GET  /orders/:id          # Get order details
POST /orders/:id/status   # Update status
POST /orders/:id/cancel   # Cancel order
```

### Products
```bash
GET /products       # List products
GET /products/:id   # Get product
```

## Example Flow

```bash
# 1. Create checkout session
curl -X POST http://localhost:3000/checkout/sessions

# 2. Add items to cart
curl -X POST http://localhost:3000/checkout/sessions/{sessionId}/cart \
  -H "Content-Type: application/json" \
  -d '{"items": [{"productId": "prod_001", "quantity": 2}]}'

# 3. Complete checkout
curl -X POST http://localhost:3000/checkout/sessions/{sessionId}/complete \
  -H "Content-Type: application/json" \
  -d '{}'

# 4. Check order
curl http://localhost:3000/orders/{orderId}
```

## Tech Stack

- **Hono** - Lightweight web framework
- **Zod** - Schema validation
- **@ucp-js/sdk** - Official UCP TypeScript types
- **TypeScript** - Type safety

## Project Structure

```
src/
├── index.ts                 # Main entry point
├── config/
│   └── ucp-profile.ts       # UCP business profile
├── routes/
│   ├── discovery.routes.ts  # /.well-known/ucp
│   ├── checkout.routes.ts   # Checkout endpoints
│   ├── order.routes.ts      # Order endpoints
│   └── product.routes.ts    # Product catalog
├── services/
│   ├── checkout.service.ts  # Checkout logic
│   ├── order.service.ts     # Order management
│   └── product.service.ts   # Product catalog
└── middleware/
    └── error-handler.ts     # Error handling
```

## License

MIT
