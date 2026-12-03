import { APIRequestContext, expect } from "@playwright/test";
import { APP_CONSTANTS } from "@constants/appConstants";

/*  Base class for every API class (BrandsApi, ProductsApi, ...): 
    - the API base URL, 
	- the headers and the login that gives an access token. 
	
	Subclasses add one method per endpoint and each method is
    a single plain request returning the raw APIResponse, so the test decides what to assert.

    The APIRequestContext is passed into every call instead of being stored: a `request` created in a
    beforeAll hook is disposed when that hook ends, so a stored one would be dead by the time tests run.
*/
export class BaseAPI {

	readonly baseUrl: string;

	constructor() {
		this.baseUrl = this.getApiBaseUrl();
	}

	/* Single place that decides which API to call. Today it is the one public Toolshop API;
	   when environments are added, resolve it here (e.g. from process.env) and nothing else changes. */
	protected getApiBaseUrl(): string {
		return APP_CONSTANTS.API_BASE_URL;
	}

	/* Without Accept: application/json the API answers validation errors with a redirect instead of a 422 */
	protected readonly headers = { Accept: "application/json" };

	protected authHeaders(accessToken: string) {
		return { ...this.headers, Authorization: `Bearer ${accessToken}` };
	}

	/* The token is valid for 5 minutes, enough for one suite: log in once in beforeAll */
	async getApiAccessToken(email: string, password: string, request: APIRequestContext): Promise<string> {
		const response = await request.post(`${this.baseUrl}/users/login`, {
			headers: this.headers,
			data: { email, password },
		});
		expect(response.status(), "login must succeed to get an access token").toBe(200);

		const { access_token } = await response.json();
		expect(access_token).toBeTruthy();
		return access_token;
	}
}
