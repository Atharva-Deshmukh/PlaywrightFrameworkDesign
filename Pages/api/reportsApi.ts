import { APIRequestContext, APIResponse } from "@playwright/test";
import { BaseAPI } from "@pages/api/baseApi";

export type ReportName =
	| "total-sales-per-country"
	| "top10-purchased-products"
	| "top10-best-selling-categories"
	| "total-sales-of-years"
	| "average-sales-per-month"
	| "average-sales-per-week"
	| "customers-by-country";

/* /reports endpoints. All of them are read-only and need an admin token, so one method serves every report. */
export class ReportsApi extends BaseAPI {

	/* Some reports take a query, e.g. { year: "2025" } or { years: "3" } */
	getReport(request: APIRequestContext, accessToken: string, report: ReportName, query: Record<string, string> = {}): Promise<APIResponse> {
		return request.get(`${this.baseUrl}/reports/${report}`, { headers: this.authHeaders(accessToken), params: query });
	}
}
