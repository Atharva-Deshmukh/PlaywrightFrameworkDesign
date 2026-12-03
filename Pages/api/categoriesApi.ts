import { APIRequestContext, APIResponse } from "@playwright/test";
import { BaseAPI } from "@pages/api/baseApi";
import type { CategoryPayload } from "@interfaces";

/* /categories endpoints. POST, PUT and PATCH need no login; only DELETE needs an admin token. */
export class CategoriesApi extends BaseAPI {

	getCategories(request: APIRequestContext): Promise<APIResponse> {
		return request.get(`${this.baseUrl}/categories`, { headers: this.headers });
	}

	/* GET /categories/{id} is not allowed (405); a single category, with its sub categories, is read from the tree route */
	getCategoryById(request: APIRequestContext, categoryId: string): Promise<APIResponse> {
		return request.get(`${this.baseUrl}/categories/tree/${categoryId}`, { headers: this.headers });
	}

	createCategory(request: APIRequestContext, payload: CategoryPayload): Promise<APIResponse> {
		return request.post(`${this.baseUrl}/categories`, { headers: this.headers, data: payload });
	}

	updateCategory(request: APIRequestContext, categoryId: string, payload: CategoryPayload): Promise<APIResponse> {
		return request.put(`${this.baseUrl}/categories/${categoryId}`, { headers: this.headers, data: payload });
	}

	patchCategory(request: APIRequestContext, categoryId: string, payload: Partial<CategoryPayload>): Promise<APIResponse> {
		return request.patch(`${this.baseUrl}/categories/${categoryId}`, { headers: this.headers, data: payload });
	}

	deleteCategory(request: APIRequestContext, accessToken: string, categoryId: string): Promise<APIResponse> {
		return request.delete(`${this.baseUrl}/categories/${categoryId}`, { headers: this.authHeaders(accessToken) });
	}
}
