import { APIRequestContext, APIResponse } from "@playwright/test";
import { BaseAPI } from "@pages/api/baseApi";

/* /favorites endpoints. Favorites belong to the logged-in customer, so every call needs that customer's token. */
export class FavoritesApi extends BaseAPI {

	getFavorites(request: APIRequestContext, accessToken: string): Promise<APIResponse> {
		return request.get(`${this.baseUrl}/favorites`, { headers: this.authHeaders(accessToken) });
	}

	getFavoriteById(request: APIRequestContext, accessToken: string, favoriteId: string): Promise<APIResponse> {
		return request.get(`${this.baseUrl}/favorites/${favoriteId}`, { headers: this.authHeaders(accessToken) });
	}

	createFavorite(request: APIRequestContext, accessToken: string, payload: { product_id?: string }): Promise<APIResponse> {
		return request.post(`${this.baseUrl}/favorites`, { headers: this.authHeaders(accessToken), data: payload });
	}

	deleteFavorite(request: APIRequestContext, accessToken: string, favoriteId: string): Promise<APIResponse> {
		return request.delete(`${this.baseUrl}/favorites/${favoriteId}`, { headers: this.authHeaders(accessToken) });
	}
}
