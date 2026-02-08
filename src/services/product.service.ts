/**
 * Mock Product Catalog
 * In production, this would connect to your actual product database
 */

export interface Product {
    id: string;
    name: string;
    description: string;
    priceInCents: number;
    currency: string;
    imageUrl: string;
    available: boolean;
    inventory: number;
}

// Sample product catalog
const products: Map<string, Product> = new Map([
    ['prod_001', {
        id: 'prod_001',
        name: 'Wireless Bluetooth Headphones',
        description: 'High-quality wireless headphones with noise cancellation',
        priceInCents: 9999,
        currency: 'USD',
        imageUrl: 'https://example.com/images/headphones.jpg',
        available: true,
        inventory: 50
    }],
    ['prod_002', {
        id: 'prod_002',
        name: 'USB-C Charging Cable',
        description: 'Fast charging cable, 6ft length',
        priceInCents: 1499,
        currency: 'USD',
        imageUrl: 'https://example.com/images/cable.jpg',
        available: true,
        inventory: 200
    }],
    ['prod_003', {
        id: 'prod_003',
        name: 'Laptop Stand',
        description: 'Ergonomic aluminum laptop stand',
        priceInCents: 4999,
        currency: 'USD',
        imageUrl: 'https://example.com/images/stand.jpg',
        available: true,
        inventory: 30
    }],
    ['prod_004', {
        id: 'prod_004',
        name: 'Mechanical Keyboard',
        description: 'RGB mechanical keyboard with Cherry MX switches',
        priceInCents: 12999,
        currency: 'USD',
        imageUrl: 'https://example.com/images/keyboard.jpg',
        available: true,
        inventory: 25
    }],
    ['prod_005', {
        id: 'prod_005',
        name: 'Wireless Mouse',
        description: 'Ergonomic wireless mouse with programmable buttons',
        priceInCents: 5999,
        currency: 'USD',
        imageUrl: 'https://example.com/images/mouse.jpg',
        available: false,
        inventory: 0
    }],
    ['bouquet_roses', {
        id: 'bouquet_roses',
        name: 'Red Rose Bouquet',
        description: 'A beautiful bouquet of fresh red roses',
        priceInCents: 3500,
        currency: 'USD',
        imageUrl: 'https://example.com/images/roses.jpg',
        available: true,
        inventory: 100
    }],
    ['gardenias', {
        id: 'gardenias',
        name: 'Gardenias',
        description: 'Fragrant white gardenias',
        priceInCents: 2500,
        currency: 'USD',
        imageUrl: 'https://example.com/images/gardenias.jpg',
        available: false,
        inventory: 0
    }]
]);

export const productService = {
    /**
     * Get all available products
     */
    getAll(): Product[] {
        return Array.from(products.values());
    },

    /**
     * Get a product by ID
     */
    getById(id: string): Product | undefined {
        return products.get(id);
    },

    /**
     * Check if a product is available
     */
    isAvailable(id: string, quantity: number = 1): boolean {
        const product = products.get(id);
        return product ? product.available && product.inventory >= quantity : false;
    },

    /**
     * Reserve inventory (for checkout)
     */
    reserveInventory(id: string, quantity: number): boolean {
        const product = products.get(id);
        if (!product || product.inventory < quantity) {
            return false;
        }
        product.inventory -= quantity;
        return true;
    },

    /**
     * Release reserved inventory (for cancelled orders)
     */
    releaseInventory(id: string, quantity: number): void {
        const product = products.get(id);
        if (product) {
            product.inventory += quantity;
        }
    }
};
