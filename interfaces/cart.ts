/* Shapes of the /carts endpoints in the Toolshop API swagger */
export interface CartItemPayload {
	product_id: string;
	quantity: number;
}

export interface CartItem {
	id: string;
	quantity: number;
	cart_id: string;
	product_id: string;
}

export interface Cart {
	id: string;
	cart_items: CartItem[];
}
