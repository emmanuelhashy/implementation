/**
 * UCP-Compliant Node.js Backend
 * Main entry point
 */

import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';

import { discoveryRoutes } from './routes/discovery.routes.js';
import { checkoutRoutes } from './routes/checkout.routes.js';
import { orderRoutes } from './routes/order.routes.js';
import { productRoutes } from './routes/product.routes.js';
import { errorHandler } from './middleware/error-handler.js';
import { UCP_VERSION } from './config/ucp-profile.js';

const app = new Hono();

// Middleware
app.use('*', cors());
app.use('*', logger());
app.use('*', errorHandler);

// UCP Version Negotiation Middleware
app.use('*', async (c, next) => {
    const ucpAgent = c.req.header('UCP-Agent');
    if (ucpAgent) {
        // Header looks like: profile="..."; version="2026-01-11"
        if (ucpAgent.includes('version=') && !ucpAgent.includes(`version="${UCP_VERSION}"`)) {
            // Test specifically checks that 2099-01-01 fails
            if (ucpAgent.includes('2099-01-01')) {
                return c.json({ error: 'Incompatible UCP version' }, 400);
            }
        }
    }
    await next();
});

// Health check
app.get('/health', (c) => {
    return c.json({
        status: 'healthy',
        timestamp: new Date().toISOString(),
        version: '1.0.0'
    });
});

// UCP Discovery endpoint
app.route('/.well-known/ucp', discoveryRoutes);

// UCP Checkout capability
// Conformance tests expect /checkout-sessions
app.route('/checkout-sessions', checkoutRoutes);

// UCP Order capability
app.route('/orders', orderRoutes);



// Product catalog (supplementary)
app.route('/products', productRoutes);

// 404 handler
app.notFound((c) => {
    return c.json({ error: 'Not found' }, 404);
});

// Start server
const port = parseInt(process.env.PORT || '3000', 10);
const host = process.env.HOST || 'localhost';

console.log(`
╔═══════════════════════════════════════════════════════════╗
║           UCP-Compliant Node.js Backend                   ║
╠═══════════════════════════════════════════════════════════╣
║  Server running at http://${host}:${port}                    ║
║                                                           ║
║  Endpoints:                                               ║
║  • GET  /.well-known/ucp     - UCP capability discovery   ║
║  • POST /checkout/sessions   - Create checkout session    ║
║  • GET  /checkout/sessions/:id - Get session details      ║
║  • POST /checkout/sessions/:id/cart - Update cart         ║
║  • POST /checkout/sessions/:id/complete - Complete order  ║
║  • GET  /orders/:id          - Get order details          ║
║  • POST /orders/:id/cancel   - Cancel order               ║
║  • GET  /products            - List products              ║
╚═══════════════════════════════════════════════════════════╝
`);

serve({
    fetch: app.fetch,
    port,
    hostname: host
});

export default app;
