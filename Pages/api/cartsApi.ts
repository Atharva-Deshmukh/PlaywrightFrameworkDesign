import { APIRequestContext, APIResponse } from "@playwright/test";
import { BaseAPI } from "@pages/api/baseApi";
import type { CartItemPayload } from "@interfaces";

/* /carts endpoints. A cart belongs to nobody: none of these calls needs a login. */
export class CartsApi extends BaseAPI {

	createCart(request: APIRequestContext): Promise<APIResponse> {
		return request.post(`${this.baseUrl}/carts`, { headers: this.headers });
	}

	getCartById(request: APIRequestContext, cartId: string): Promise<APIResponse> {
		return request.get(`${this.baseUrl}/carts/${cartId}`, { headers: this.headers });
	}

	/* Adds the product to the cart (or raises its quantity when it is already there) */
	addItem(request: APIRequestContext, cartId: string, payload: Partial<CartItemPayload>): Promise<APIResponse> {
		return request.post(`${this.baseUrl}/carts/${cartId}`, { headers: this.headers, data: payload });
	}

	updateItemQuantity(request: APIRequestContext, cartId: string, payload: Partial<CartItemPayload>): Promise<APIResponse> {
		return request.put(`${this.baseUrl}/carts/${cartId}/product/quantity`, { headers: this.headers, data: payload });
	}

	removeItem(request: APIRequestContext, cartId: string, productId: string): Promise<APIResponse> {
		return request.delete(`${this.baseUrl}/carts/${cartId}/product/${productId}`, { headers: this.headers });
	}

	deleteCart(request: APIRequestContext, cartId: string): Promise<APIResponse> {
		return request.delete(`${this.baseUrl}/carts/${cartId}`, { headers: this.headers });
	}
}
