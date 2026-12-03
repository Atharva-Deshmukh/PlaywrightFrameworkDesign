import { APIRequestContext, APIResponse } from "@playwright/test";
import { BaseAPI } from "@pages/api/baseApi";
import type { ProductPayload } from "@interfaces";

/* /products endpoints. POST, PUT and PATCH need no login; only DELETE needs an admin token. */
export class ProductsApi extends BaseAPI {

	/* A product needs a brand, a category and an image; the images are seeded, so a test picks one from here */
	getImages(request: APIRequestContext): Promise<APIResponse> {
		return request.get(`${this.baseUrl}/images`, { headers: this.headers });
	}

	/* Paginated. Filters go in the query string, e.g. { by_brand: brandId, page: "2" } */
	getProducts(request: APIRequestContext, query: Record<string, string> = {}): Promise<APIResponse> {
		return request.get(`${this.baseUrl}/products`, { headers: this.headers, params: query });
	}

	getProductById(request: APIRequestContext, productId: string): Promise<APIResponse> {
		return request.get(`${this.baseUrl}/products/${productId}`, { headers: this.headers });
	}

	createProduct(request: APIRequestContext, payload: ProductPayload): Promise<APIResponse> {
		return request.post(`${this.baseUrl}/products`, { headers: this.headers, data: payload });
	}

	updateProduct(request: APIRequestContext, productId: string, payload: ProductPayload): Promise<APIResponse> {
		return request.put(`${this.baseUrl}/products/${productId}`, { headers: this.headers, data: payload });
	}

	patchProduct(request: APIRequestContext, productId: string, payload: Partial<ProductPayload>): Promise<APIResponse> {
		return request.patch(`${this.baseUrl}/products/${productId}`, { headers: this.headers, data: payload });
	}

	deleteProduct(request: APIRequestContext, accessToken: string, productId: string): Promise<APIResponse> {
		return request.delete(`${this.baseUrl}/products/${productId}`, { headers: this.authHeaders(accessToken) });
	}
}
