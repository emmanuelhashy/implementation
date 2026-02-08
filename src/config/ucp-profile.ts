/**
 * UCP Business Profile Configuration
 * Defines the merchant's capabilities for UCP discovery
 */

export const UCP_VERSION = '2026-01-11';

export interface UCPCapability {
    name: string;
    version: string;
    schema: string;
    spec?: string;
}

export interface UCPService {
    version: string;
    spec: string;
    rest?: {
        schema: string;
        endpoint: string;
    };
}

export interface UCPPaymentHandler {
    id: string;
    name: string;
    version: string;
    spec: string;
    config_schema: string;
    instrument_schemas: string[];
    config: Record<string, any>;
}

export interface UCPBusinessProfile {
    ucp: {
        version: string;
        services: Record<string, UCPService>;
        capabilities: UCPCapability[];
    };
    payment?: {
        handlers: UCPPaymentHandler[];
    };
    name?: string;
    domain?: string;
}

/**
 * Creates the UCP Business Profile for capability discovery
 */
export function createBusinessProfile(baseUrl: string): UCPBusinessProfile {
    // Standard UCP documentation URLs (using known valid paths if possible, or base URL)
    const ucpDocBase = 'https://ucp.dev';

    return {
        name: process.env.BUSINESS_NAME || 'Demo Store',
        domain: process.env.BUSINESS_DOMAIN || 'demo-store.example.com',
        ucp: {
            version: UCP_VERSION,
            services: {
                'dev.ucp.shopping': {
                    version: UCP_VERSION,
                    spec: `${ucpDocBase}`,
                    rest: {
                        schema: `${ucpDocBase}`,
                        endpoint: `${baseUrl}`
                    }
                }
            },
            capabilities: [
                {
                    name: 'dev.ucp.shopping.checkout',
                    version: UCP_VERSION,
                    schema: `${ucpDocBase}`,
                    spec: `${ucpDocBase}`
                },
                {
                    name: 'dev.ucp.shopping.order',
                    version: UCP_VERSION,
                    schema: `${ucpDocBase}`,
                    spec: `${ucpDocBase}`
                },
                {
                    name: 'dev.ucp.shopping.discount',
                    version: UCP_VERSION,
                    schema: `${ucpDocBase}`,
                    spec: `${ucpDocBase}`
                },
                {
                    name: 'dev.ucp.shopping.fulfillment',
                    version: UCP_VERSION,
                    schema: `${ucpDocBase}`,
                    spec: `${ucpDocBase}`
                },
                {
                    name: 'dev.ucp.shopping.buyer_consent',
                    version: UCP_VERSION,
                    schema: `${ucpDocBase}`,
                    spec: `${ucpDocBase}`
                }
            ]
        },
        payment: {
            handlers: [
                {
                    id: 'google_pay',
                    name: 'com.google.pay',
                    version: UCP_VERSION,
                    spec: `${ucpDocBase}`,
                    config_schema: `${ucpDocBase}`,
                    instrument_schemas: [`${ucpDocBase}`],
                    config: {
                        merchantId: '1234567890',
                        merchantName: 'Demo Merchant'
                    }
                },
                {
                    id: 'mock_payment_handler',
                    name: 'dev.ucp.mock_payment',
                    version: UCP_VERSION,
                    spec: `${ucpDocBase}`,
                    config_schema: `${ucpDocBase}`,
                    instrument_schemas: [`${ucpDocBase}`],
                    config: {}
                },
                {
                    id: 'shop_pay',
                    name: 'com.shopify.shop_pay',
                    version: UCP_VERSION,
                    spec: `${ucpDocBase}`,
                    config_schema: `${ucpDocBase}`,
                    instrument_schemas: [`${ucpDocBase}`],
                    config: {
                        shop_id: '12345'
                    }
                }
            ]
        }
    };
}


