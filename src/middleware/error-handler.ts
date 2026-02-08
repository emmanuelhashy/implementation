/**
 * Error Handler Middleware
 * Provides consistent UCP-compliant error responses
 */

import type { Context, Next } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { ZodError } from 'zod';

export interface UCPError {
    error: string;
    code?: string;
    details?: unknown;
}

/**
 * Global error handler middleware
 */
export async function errorHandler(c: Context, next: Next) {
    try {
        await next();
    } catch (error) {
        console.error('[Error]', error);

        // Handle Zod validation errors
        if (error instanceof ZodError) {
            const response: UCPError = {
                error: 'Validation error',
                code: 'VALIDATION_ERROR',
                details: error.errors.map(e => ({
                    path: e.path.join('.'),
                    message: e.message
                }))
            };
            return c.json(response, 400);
        }

        // Handle HTTP exceptions
        if (error instanceof HTTPException) {
            const response: UCPError = {
                error: error.message,
                code: `HTTP_${error.status}`
            };
            return c.json(response, error.status);
        }

        // Handle generic errors
        if (error instanceof Error) {
            const response: UCPError = {
                error: error.message,
                code: 'INTERNAL_ERROR'
            };
            return c.json(response, 500);
        }

        // Unknown error
        const response: UCPError = {
            error: 'An unexpected error occurred',
            code: 'UNKNOWN_ERROR'
        };
        return c.json(response, 500);
    }
}

/**
 * Request logging middleware
 */
export async function requestLogger(c: Context, next: Next) {
    const start = Date.now();
    const method = c.req.method;
    const path = c.req.path;

    await next();

    const duration = Date.now() - start;
    const status = c.res.status;

    console.log(`[${new Date().toISOString()}] ${method} ${path} ${status} ${duration}ms`);
}
