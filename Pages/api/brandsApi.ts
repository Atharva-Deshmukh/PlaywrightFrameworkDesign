import { APIRequestContext, APIResponse } from "@playwright/test";
import { BaseAPI } from "@pages/api/baseApi";
import type { BrandPayload } from "@interfaces";

/* /brands endpoints. POST, PUT and PATCH need no login; only DELETE needs an admin token. */
export class BrandsApi extends BaseAPI {

	getBrands(request: APIRequestContext): Promise<APIResponse> {
		return request.get(`${this.baseUrl}/brands`, { headers: this.headers });
	}

	getBrandById(request: APIRequestContext, brandId: string): Promise<APIResponse> {
		return request.get(`${this.baseUrl}/brands/${brandId}`, { headers: this.headers });
	}

	createBrand(request: APIRequestContext, payload: BrandPayload): Promise<APIResponse> {
		return request.post(`${this.baseUrl}/brands`, { headers: this.headers, data: payload });
	}

	updateBrand(request: APIRequestContext, brandId: string, payload: BrandPayload): Promise<APIResponse> {
		return request.put(`${this.baseUrl}/brands/${brandId}`, { headers: this.headers, data: payload });
	}

	patchBrand(request: APIRequestContext, brandId: string, payload: Partial<BrandPayload>): Promise<APIResponse> {
		return request.patch(`${this.baseUrl}/brands/${brandId}`, { headers: this.headers, data: payload });
	}

	deleteBrand(request: APIRequestContext, accessToken: string, brandId: string): Promise<APIResponse> {
		return request.delete(`${this.baseUrl}/brands/${brandId}`, { headers: this.authHeaders(accessToken) });
	}
}
