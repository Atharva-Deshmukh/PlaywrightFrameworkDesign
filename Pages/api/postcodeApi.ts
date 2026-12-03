import { APIRequestContext, APIResponse } from "@playwright/test";
import { BaseAPI } from "@pages/api/baseApi";

/* /postcode-lookup endpoint: address details for a postcode, no login needed */
export class PostcodeApi extends BaseAPI {

	/* country and postcode are required, house_number is optional */
	lookupPostcode(request: APIRequestContext, query: Record<string, string> = {}): Promise<APIResponse> {
		return request.get(`${this.baseUrl}/postcode-lookup`, { headers: this.headers, params: query });
	}
}
