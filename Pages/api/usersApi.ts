import { APIRequestContext, APIResponse } from "@playwright/test";
import { BaseAPI } from "@pages/api/baseApi";
import type { UserPayload } from "@interfaces";

/* /users endpoints. Registering a user needs no login; reading, updating and deleting one needs an admin token. */
export class UsersApi extends BaseAPI {

	/* Paginated; admin only */
	getUsers(request: APIRequestContext, accessToken: string, query: Record<string, string> = {}): Promise<APIResponse> {
		return request.get(`${this.baseUrl}/users`, { headers: this.authHeaders(accessToken), params: query });
	}

	getUserById(request: APIRequestContext, accessToken: string, userId: string): Promise<APIResponse> {
		return request.get(`${this.baseUrl}/users/${userId}`, { headers: this.authHeaders(accessToken) });
	}

	/* "Create" for users: the endpoint is /users/register */
	registerUser(request: APIRequestContext, payload: UserPayload): Promise<APIResponse> {
		return request.post(`${this.baseUrl}/users/register`, { headers: this.headers, data: payload });
	}

	updateUser(request: APIRequestContext, accessToken: string, userId: string, payload: UserPayload): Promise<APIResponse> {
		return request.put(`${this.baseUrl}/users/${userId}`, { headers: this.authHeaders(accessToken), data: payload });
	}

	patchUser(request: APIRequestContext, accessToken: string, userId: string, payload: Partial<UserPayload>): Promise<APIResponse> {
		return request.patch(`${this.baseUrl}/users/${userId}`, { headers: this.authHeaders(accessToken), data: payload });
	}

	deleteUser(request: APIRequestContext, accessToken: string, userId: string): Promise<APIResponse> {
		return request.delete(`${this.baseUrl}/users/${userId}`, { headers: this.authHeaders(accessToken) });
	}

	/* The account calls below act on the logged-in user. login returns the raw response so a test can also check the refusals. */
	login(request: APIRequestContext, credentials: { email?: string; password?: string }): Promise<APIResponse> {
		return request.post(`${this.baseUrl}/users/login`, { headers: this.headers, data: credentials });
	}

	getCurrentUser(request: APIRequestContext, accessToken: string): Promise<APIResponse> {
		return request.get(`${this.baseUrl}/users/me`, { headers: this.authHeaders(accessToken) });
	}

	/* Returns a new token and invalidates the one that was sent */
	refreshToken(request: APIRequestContext, accessToken: string): Promise<APIResponse> {
		return request.get(`${this.baseUrl}/users/refresh`, { headers: this.authHeaders(accessToken) });
	}

	logout(request: APIRequestContext, accessToken: string): Promise<APIResponse> {
		return request.get(`${this.baseUrl}/users/logout`, { headers: this.authHeaders(accessToken) });
	}

	changePassword(request: APIRequestContext, accessToken: string, payload: { current_password: string; new_password: string; new_password_confirmation: string }): Promise<APIResponse> {
		return request.post(`${this.baseUrl}/users/change-password`, { headers: this.authHeaders(accessToken), data: payload });
	}

	forgotPassword(request: APIRequestContext, email: string): Promise<APIResponse> {
		return request.post(`${this.baseUrl}/users/forgot-password`, { headers: this.headers, data: { email } });
	}
}
