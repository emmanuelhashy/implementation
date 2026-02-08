/**
 * Discovery Routes
 * Implements the UCP discovery endpoint at /.well-known/ucp
 */

import { Hono } from 'hono';
import { createBusinessProfile } from '../config/ucp-profile.js';

export const discoveryRoutes = new Hono();

/**
 * GET /.well-known/ucp
 * Returns the business profile for capability discovery
 */
discoveryRoutes.get('/', (c) => {
    const host = c.req.header('host') || 'localhost:3000';
    const protocol = c.req.header('x-forwarded-proto') || 'http';
    const baseUrl = `${protocol}://${host}`;

    const profile = createBusinessProfile(baseUrl);

    return c.json(profile);
});
