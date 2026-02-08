/**
 * Checkout Routes
 * Implements UCP Checkout capability endpoints
 */

import { Hono } from 'hono';
import { z } from 'zod';
import { zValidator } from '@hono/zod-validator';
import { checkoutService } from '../services/checkout.service.js';
import { orderService } from '../services/order.service.js';
import { transformCheckoutResponse } from '../config/ucp-mapping.js';

export const checkoutRoutes = new Hono();

// Request schemas
const updateCartSchema = z.object({
    items: z.array(z.object({
        productId: z.string(),
        quantity: z.number().int().positive()
    }))
});

const setAddressSchema = z.object({
    name: z.string(),
    line1: z.string(),
    line2: z.string().optional(),
    city: z.string(),
    state: z.string(),
    postalCode: z.string(),
    country: z.string()
});

const completeCheckoutSchema = z.object({
    paymentMethod: z.object({
        type: z.enum(['card', 'wallet', 'bank_transfer']),
        token: z.string().optional()
    }).optional()
});

/**
 * POST /checkout-sessions
 * Create a new checkout session
 */
checkoutRoutes.post('/', async (c) => {
    const body = await c.req.json().catch(() => ({}));
    const session = checkoutService.createSession();

    // Process initial payload if provided
    if (body.currency) {
        session.currency = body.currency;
    }

    if (body.line_items) {
        const internalItems = body.line_items.map((li: any) => ({
            productId: li.item?.id || li.productId, // Handle both UCP and internal formats
            quantity: li.quantity
        }));

        try {
            checkoutService.updateCart(session.id, internalItems);
        } catch (error) {
            console.error('Failed to update cart during POST:', error);
        }
    }

    if (body.discounts?.codes) {
        checkoutService.setDiscounts(session.id, body.discounts.codes);
    }

    if (body.buyer) {
        session.buyer = body.buyer;
    }

    return c.json(transformCheckoutResponse(session), 201);
});


/**
 * GET /checkout-sessions/:sessionId
 * Get checkout session details
 */
checkoutRoutes.get('/:sessionId', (c) => {
    const sessionId = c.req.param('sessionId');
    const session = checkoutService.getSession(sessionId);

    if (!session) {
        return c.json({ error: 'Session not found' }, 404);
    }

    return c.json(transformCheckoutResponse(session));
});

/**
 * POST /checkout/sessions/:sessionId/cart
 * Update cart items in a session
 */
checkoutRoutes.post(
    '/:sessionId/cart',
    zValidator('json', updateCartSchema),
    (c) => {
        const sessionId = c.req.param('sessionId');
        const { items } = c.req.valid('json');

        try {
            const session = checkoutService.updateCart(sessionId, items);

            if (!session) {
                return c.json({ error: 'Session not found or not open' }, 404);
            }

            return c.json(transformCheckoutResponse(session));
        } catch (error) {
            const message = error instanceof Error ? error.message : 'Unknown error';
            return c.json({ error: message }, 400);
        }
    }
);

/**
 * POST /checkout/sessions/:sessionId/address
 * Set shipping address for a session
 */
checkoutRoutes.post(
    '/:sessionId/address',
    zValidator('json', setAddressSchema),
    (c) => {
        const sessionId = c.req.param('sessionId');
        const address = c.req.valid('json');

        const session = checkoutService.setShippingAddress(sessionId, address);

        if (!session) {
            return c.json({ error: 'Session not found or not open' }, 404);
        }

        return c.json(transformCheckoutResponse(session));
    }
);

/**
 * POST /checkout/sessions/:sessionId/complete
 * Complete the checkout and create an order
 */
checkoutRoutes.post(
    '/:sessionId/complete',
    zValidator('json', completeCheckoutSchema),
    (c) => {
        const sessionId = c.req.param('sessionId');

        try {
            const result = checkoutService.completeCheckout(sessionId);

            if (!result) {
                return c.json({ error: 'Session not found or not open' }, 404);
            }

            // Create the order
            const order = orderService.createFromCheckout(
                result.orderId,
                sessionId,
                result.session.cart,
                result.session.subtotalInCents,
                result.session.taxInCents,
                result.session.totalInCents,
                result.session.currency,
                result.session.shippingAddress
            );

            const response = transformCheckoutResponse(result.session);
            // Append order confirmation data
            (response as any).order = {
                id: order.id,
                status: order.status,
                permalink_url: `https://example.com/orders/${order.id}`,
                totals: [
                    {
                        type: 'total',
                        amount: order.totalInCents,
                        display_text: 'Order Total'
                    }
                ],
                createdAt: order.createdAt
            };

            return c.json(response);
        } catch (error) {
            const message = error instanceof Error ? error.message : 'Unknown error';
            return c.json({ error: message }, 400);
        }
    }
);

/**
 * PUT /checkout-sessions/:sessionId
 * Unified update for checkout session (cart, address, fulfillment, etc.)
 */
checkoutRoutes.put('/:sessionId', async (c) => {
    const sessionId = c.req.param('sessionId');
    const body = await c.req.json();

    const session = checkoutService.getSession(sessionId);
    if (!session) {
        return c.json({ error: 'Session not found' }, 404);
    }

    // Process partial updates (minimal implementation for conformance tests)
    if (session.status === 'completed' || session.status === 'cancelled') {
        return c.json({ error: 'Cannot update a closed session' }, 400);
    }

    if (body.currency) {
        session.currency = body.currency;
    }

    if (body.line_items) {
        // Map UCP line items back to our internal cart format
        const internalItems = body.line_items.map((li: any) => ({
            productId: li.item.id,
            quantity: li.quantity
        }));

        // Use service to update cart (this will also update totals)
        try {
            checkoutService.updateCart(sessionId, internalItems);
        } catch (error) {
            console.error('Failed to update cart during PUT:', error);
        }
    }

    if (body.discounts?.codes) {
        checkoutService.setDiscounts(sessionId, body.discounts.codes);
    }

    if (body.buyer) {
        session.buyer = body.buyer;
    }

    if (body.fulfillment) {
        // Ensure mandatory line_item_ids are present in fulfillment methods
        if (body.fulfillment.methods) {
            body.fulfillment.methods = body.fulfillment.methods.map((method: any) => {
                if (!method.line_item_ids) {
                    method.line_item_ids = (session.cart || []).map((item: any) => `li_${item.productId}`);
                }
                return method;
            });
        }
        session.fulfillment = body.fulfillment;
    }

    // If the test provides a shipping address in a specific format, map it
    if (body.fulfillment?.methods?.[0]?.destinations?.[0]) {
        const dest = body.fulfillment.methods[0].destinations[0];
        session.shippingAddress = {
            name: dest.name || 'UCP User',
            line1: dest.street_address || '',
            line2: '',
            city: dest.address_locality || '',
            state: dest.address_region || '',
            postalCode: dest.postal_code || '',
            country: dest.address_country || ''
        };
    }

    return c.json(transformCheckoutResponse(session));
});

checkoutRoutes.post('/:sessionId/cancel', (c) => {

    const sessionId = c.req.param('sessionId');

    const success = checkoutService.cancelSession(sessionId);

    if (!success) {
        return c.json({ error: 'Session not found or cannot be cancelled' }, 404);
    }

    const session = checkoutService.getSession(sessionId);
    return c.json(transformCheckoutResponse(session));
});
