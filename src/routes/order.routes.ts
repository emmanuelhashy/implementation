/**
 * Order Routes
 * Implements UCP Order capability endpoints
 */

import { Hono } from 'hono';
import { z } from 'zod';
import { zValidator } from '@hono/zod-validator';
import { orderService, type OrderStatus } from '../services/order.service.js';

export const orderRoutes = new Hono();

// Request schemas
const updateStatusSchema = z.object({
    status: z.enum(['processing', 'shipped', 'delivered', 'refunded']),
    trackingNumber: z.string().optional()
});

const cancelOrderSchema = z.object({
    reason: z.string().optional()
});

/**
 * GET /orders
 * List all orders (for testing/admin purposes)
 */
orderRoutes.get('/', (c) => {
    const orders = orderService.getAll();

    return c.json({
        orders: orders.map(order => ({
            id: order.id,
            status: order.status,
            itemCount: order.items.length,
            totalInCents: order.totalInCents,
            currency: order.currency,
            createdAt: order.createdAt
        })),
        total: orders.length
    });
});

/**
 * GET /orders/:orderId
 * Get order details
 */
orderRoutes.get('/:orderId', (c) => {
    const orderId = c.req.param('orderId');
    const order = orderService.getById(orderId);

    if (!order) {
        return c.json({ error: 'Order not found' }, 404);
    }

    return c.json({
        id: order.id,
        checkoutSessionId: order.checkoutSessionId,
        status: order.status,
        items: order.items,
        shippingAddress: order.shippingAddress,
        trackingNumber: order.trackingNumber,
        totals: {
            subtotal: order.subtotalInCents,
            tax: order.taxInCents,
            total: order.totalInCents,
            currency: order.currency
        },
        createdAt: order.createdAt,
        updatedAt: order.updatedAt
    });
});

/**
 * POST /orders/:orderId/status
 * Update order status (for merchant use)
 */
orderRoutes.post(
    '/:orderId/status',
    zValidator('json', updateStatusSchema),
    (c) => {
        const orderId = c.req.param('orderId');
        const { status, trackingNumber } = c.req.valid('json');

        try {
            const order = orderService.updateStatus(orderId, status as OrderStatus, trackingNumber);

            if (!order) {
                return c.json({ error: 'Order not found' }, 404);
            }

            return c.json({
                id: order.id,
                status: order.status,
                trackingNumber: order.trackingNumber,
                updatedAt: order.updatedAt
            });
        } catch (error) {
            const message = error instanceof Error ? error.message : 'Unknown error';
            return c.json({ error: message }, 400);
        }
    }
);

/**
 * POST /orders/:orderId/cancel
 * Cancel an order
 */
orderRoutes.post(
    '/:orderId/cancel',
    zValidator('json', cancelOrderSchema),
    (c) => {
        const orderId = c.req.param('orderId');
        const { reason } = c.req.valid('json');

        try {
            const order = orderService.cancelOrder(orderId, reason);

            if (!order) {
                return c.json({ error: 'Order not found' }, 404);
            }

            return c.json({
                id: order.id,
                status: order.status,
                updatedAt: order.updatedAt
            });
        } catch (error) {
            const message = error instanceof Error ? error.message : 'Unknown error';
            return c.json({ error: message }, 400);
        }
    }
);
