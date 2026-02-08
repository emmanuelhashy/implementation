/**
 * Order Service
 * Manages order lifecycle and status transitions
 */

import { randomUUID } from 'crypto';
import type { CartItem, ShippingAddress } from './checkout.service.js';
import { productService } from './product.service.js';

export type OrderStatus =
    | 'pending'
    | 'confirmed'
    | 'processing'
    | 'shipped'
    | 'delivered'
    | 'cancelled'
    | 'refunded';

export interface OrderItem {
    productId: string;
    productName: string;
    quantity: number;
    priceInCents: number;
    lineTotal: number;
}

export interface Order {
    id: string;
    checkoutSessionId: string;
    status: OrderStatus;
    items: OrderItem[];
    subtotalInCents: number;
    taxInCents: number;
    totalInCents: number;
    currency: string;
    shippingAddress?: ShippingAddress;
    trackingNumber?: string;
    createdAt: string;
    updatedAt: string;
}

// In-memory storage for orders
const orders: Map<string, Order> = new Map();

// Webhook subscribers (for order status updates)
const webhookSubscribers: Set<string> = new Set();

export const orderService = {
    /**
     * Create an order from a completed checkout session
     */
    createFromCheckout(
        orderId: string,
        checkoutSessionId: string,
        cart: CartItem[],
        subtotalInCents: number,
        taxInCents: number,
        totalInCents: number,
        currency: string,
        shippingAddress?: ShippingAddress
    ): Order {
        const now = new Date().toISOString();

        const order: Order = {
            id: orderId,
            checkoutSessionId,
            status: 'confirmed',
            items: cart.map(item => ({
                productId: item.productId,
                productName: item.product.name,
                quantity: item.quantity,
                priceInCents: item.product.priceInCents,
                lineTotal: item.lineTotal
            })),
            subtotalInCents,
            taxInCents,
            totalInCents,
            currency,
            shippingAddress,
            createdAt: now,
            updatedAt: now
        };

        orders.set(order.id, order);

        // Notify webhooks
        this.notifyWebhooks(order, 'order.created');

        return order;
    },

    /**
     * Get an order by ID
     */
    getById(orderId: string): Order | undefined {
        return orders.get(orderId);
    },

    /**
     * Update order status
     */
    updateStatus(orderId: string, status: OrderStatus, trackingNumber?: string): Order | null {
        const order = orders.get(orderId);
        if (!order) {
            return null;
        }

        // Validate status transitions
        const validTransitions: Record<OrderStatus, OrderStatus[]> = {
            pending: ['confirmed', 'cancelled'],
            confirmed: ['processing', 'cancelled'],
            processing: ['shipped', 'cancelled'],
            shipped: ['delivered'],
            delivered: ['refunded'],
            cancelled: [],
            refunded: []
        };

        if (!validTransitions[order.status].includes(status)) {
            throw new Error(`Invalid status transition: ${order.status} -> ${status}`);
        }

        order.status = status;
        order.updatedAt = new Date().toISOString();

        if (trackingNumber) {
            order.trackingNumber = trackingNumber;
        }

        // Notify webhooks
        this.notifyWebhooks(order, `order.${status}`);

        return order;
    },

    /**
     * Cancel an order
     */
    cancelOrder(orderId: string, reason?: string): Order | null {
        const order = orders.get(orderId);
        if (!order) {
            return null;
        }

        // Can only cancel pending, confirmed, or processing orders
        if (!['pending', 'confirmed', 'processing'].includes(order.status)) {
            throw new Error(`Cannot cancel order in status: ${order.status}`);
        }

        // Release inventory
        for (const item of order.items) {
            productService.releaseInventory(item.productId, item.quantity);
        }

        order.status = 'cancelled';
        order.updatedAt = new Date().toISOString();

        // Notify webhooks
        this.notifyWebhooks(order, 'order.cancelled');

        return order;
    },

    /**
     * Register a webhook URL for order updates
     */
    registerWebhook(url: string): void {
        webhookSubscribers.add(url);
    },

    /**
     * Unregister a webhook URL
     */
    unregisterWebhook(url: string): void {
        webhookSubscribers.delete(url);
    },

    /**
     * Notify all registered webhooks of an order event
     * In production, this would make actual HTTP requests
     */
    notifyWebhooks(order: Order, event: string): void {
        const payload = {
            event,
            timestamp: new Date().toISOString(),
            data: order
        };

        // Log webhook notifications (in production, send actual HTTP requests)
        console.log(`[Webhook] ${event}:`, JSON.stringify(payload, null, 2));

        // In production:
        // for (const url of webhookSubscribers) {
        //   fetch(url, { method: 'POST', body: JSON.stringify(payload) });
        // }
    },

    /**
     * Get all orders (for admin/testing)
     */
    getAll(): Order[] {
        return Array.from(orders.values());
    }
};
