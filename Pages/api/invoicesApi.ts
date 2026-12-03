import { APIRequestContext, APIResponse } from "@playwright/test";
import { BaseAPI } from "@pages/api/baseApi";
import type { GuestInvoicePayload, InvoicePayload, InvoiceStatus } from "@interfaces";

/* /invoices endpoints. Every call needs a token except the guest invoice. This API version has no working DELETE. */
export class InvoicesApi extends BaseAPI {

	/* Paginated; a customer sees only their own invoices */
	getInvoices(request: APIRequestContext, accessToken: string, query: Record<string, string> = {}): Promise<APIResponse> {
		return request.get(`${this.baseUrl}/invoices`, { headers: this.authHeaders(accessToken), params: query });
	}

	getInvoiceById(request: APIRequestContext, accessToken: string, invoiceId: string): Promise<APIResponse> {
		return request.get(`${this.baseUrl}/invoices/${invoiceId}`, { headers: this.authHeaders(accessToken) });
	}

	createInvoice(request: APIRequestContext, accessToken: string, payload: Partial<InvoicePayload>): Promise<APIResponse> {
		return request.post(`${this.baseUrl}/invoices`, { headers: this.authHeaders(accessToken), data: payload });
	}

	/* Checkout without an account: no token */
	createGuestInvoice(request: APIRequestContext, payload: Partial<GuestInvoicePayload>): Promise<APIResponse> {
		return request.post(`${this.baseUrl}/invoices/guest`, { headers: this.headers, data: payload });
	}

	updateInvoice(request: APIRequestContext, accessToken: string, invoiceId: string, payload: InvoicePayload): Promise<APIResponse> {
		return request.put(`${this.baseUrl}/invoices/${invoiceId}`, { headers: this.authHeaders(accessToken), data: payload });
	}

	patchInvoice(request: APIRequestContext, accessToken: string, invoiceId: string, payload: Partial<InvoicePayload>): Promise<APIResponse> {
		return request.patch(`${this.baseUrl}/invoices/${invoiceId}`, { headers: this.authHeaders(accessToken), data: payload });
	}

	updateInvoiceStatus(request: APIRequestContext, accessToken: string, invoiceId: string, payload: { status: InvoiceStatus | string; status_message?: string | null }): Promise<APIResponse> {
		return request.put(`${this.baseUrl}/invoices/${invoiceId}/status`, { headers: this.authHeaders(accessToken), data: payload });
	}

	deleteInvoice(request: APIRequestContext, accessToken: string, invoiceId: string): Promise<APIResponse> {
		return request.delete(`${this.baseUrl}/invoices/${invoiceId}`, { headers: this.authHeaders(accessToken) });
	}

	searchInvoices(request: APIRequestContext, accessToken: string, query: Record<string, string>): Promise<APIResponse> {
		return request.get(`${this.baseUrl}/invoices/search`, { headers: this.authHeaders(accessToken), params: query });
	}

	/* These two routes take the invoice NUMBER (INV-2026000010), not the id */
	getPdfStatus(request: APIRequestContext, accessToken: string, invoiceNumber: string): Promise<APIResponse> {
		return request.get(`${this.baseUrl}/invoices/${invoiceNumber}/download-pdf-status`, { headers: this.authHeaders(accessToken) });
	}

	downloadPdf(request: APIRequestContext, accessToken: string, invoiceNumber: string): Promise<APIResponse> {
		return request.get(`${this.baseUrl}/invoices/${invoiceNumber}/download-pdf`, { headers: this.authHeaders(accessToken) });
	}
}
