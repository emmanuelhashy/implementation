/**
 * Product Routes
 * Endpoints for browsing the product catalog
 */

import { Hono } from 'hono';
import { productService } from '../services/product.service.js';

export const productRoutes = new Hono();

/**
 * GET /products
 * List all products
 */
productRoutes.get('/', (c) => {
    const products = productService.getAll();

    return c.json({
        products: products.map(p => ({
            id: p.id,
            name: p.name,
            description: p.description,
            priceInCents: p.priceInCents,
            currency: p.currency,
            imageUrl: p.imageUrl,
            available: p.available
        })),
        total: products.length
    });
});

/**
 * GET /products/:productId
 * Get a single product
 */
productRoutes.get('/:productId', (c) => {
    const productId = c.req.param('productId');
    const product = productService.getById(productId);

    if (!product) {
        return c.json({ error: 'Product not found' }, 404);
    }

    return c.json({
        id: product.id,
        name: product.name,
        description: product.description,
        priceInCents: product.priceInCents,
        currency: product.currency,
        imageUrl: product.imageUrl,
        available: product.available,
        inventory: product.inventory
    });
});
