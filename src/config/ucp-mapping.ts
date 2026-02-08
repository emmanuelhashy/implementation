/**
 * UCP Mapping Utilities
 * Helpers to transform internal models to UCP-compliant responses
 */

import { UCP_VERSION } from './ucp-profile.js';

/**
 * Maps internal checkout session status to UCP status literals
 */
export function mapStatus(status: string): string {
    switch (status) {
        case 'open': return 'incomplete';
        case 'processing': return 'complete_in_progress';
        case 'completed': return 'completed';
        case 'cancelled': return 'canceled';
        case 'expired': return 'canceled';
        default: return 'incomplete';
    }
}

/**
 * Transforms an internal checkout session to a UCP-compliant Checkout response
 */
export function transformCheckoutResponse(session: any) {
    return {
        ucp: {
            version: UCP_VERSION,
            capabilities: [
                {
                    name: 'dev.ucp.shopping.checkout',
                    version: UCP_VERSION
                }
            ]
        },
        id: session.id,
        status: mapStatus(session.status),
        currency: session.currency,
        line_items: (session.cart || []).map((item: any) => ({
            id: `li_${item.productId}`,
            item: {
                id: item.productId,
                title: item.product.name,
                price: item.product.priceInCents,
                image_url: item.product.imageUrl
            },
            quantity: item.quantity,
            totals: [
                {
                    type: 'subtotal',
                    amount: item.lineTotal,
                    display_text: 'Line Item Subtotal'
                },
                {
                    type: 'total',
                    amount: item.lineTotal,
                    display_text: 'Line Item Total'
                }
            ]
        })),
        totals: [
            {
                type: 'subtotal',
                amount: session.subtotalInCents,
                display_text: 'Subtotal'
            },
            {
                type: 'tax',
                amount: session.taxInCents,
                display_text: 'Tax'
            },
            {
                type: 'total',
                amount: session.totalInCents,
                display_text: 'Total'
            }
        ],
        links: [
            {
                type: 'terms_of_service',
                url: 'https://example.com/tos',
                title: 'Terms of Service'
            },
            {
                type: 'privacy_policy',
                url: 'https://example.com/privacy',
                title: 'Privacy Policy'
            }
        ],
        discounts: session.discounts || {
            codes: [],
            applied: []
        },
        buyer: session.buyer,
        payment: {
            handlers: []
        },
        fulfillment: session.fulfillment || {
            methods: [
                {
                    id: 'shipping_method_1',
                    type: 'shipping',
                    line_item_ids: (session.cart || []).map((item: any) => `li_${item.productId}`),
                    destinations: session.shippingAddress ? [
                        {
                            id: 'dest_1',
                            street_address: session.shippingAddress.line1,
                            address_locality: session.shippingAddress.city,
                            address_region: session.shippingAddress.state,
                            postal_code: session.shippingAddress.postalCode,
                            address_country: session.shippingAddress.country
                        }
                    ] : [],
                    selected_destination_id: session.shippingAddress ? 'dest_1' : undefined,
                    groups: session.shippingAddress ? [
                        {
                            id: 'group_1',
                            options: [
                                {
                                    id: 'opt_standard',
                                    title: 'Standard Shipping',
                                    amount: 1000,
                                    currency: session.currency
                                }
                            ],
                            selected_option_id: 'opt_standard'
                        }
                    ] : []
                }
            ]
        },
        expires_at: session.expiresAt
    };
}

