import { APIRequestContext, expect } from "@playwright/test";
import { ApiManager } from "@pages/api/apiManager";
import { buildUserPayload, INVOICE_POSTCODE_QUERY, PostcodeAddress } from "@testdata/apiData";
import type { CartItemPayload, Product } from "@interfaces";
import { getUser } from "../Users";

export interface TestCustomer {
	id: string;
	email: string;
	password: string;
	accessToken: string;
}

/* A throwaway customer for suites that need someone other than the admin: registers one and logs in */
export async function registerCustomerAndLogin(apiManager: ApiManager, request: APIRequestContext): Promise<TestCustomer> {
	const payload = buildUserPayload();
	const response = await apiManager.users().registerUser(request, payload);
	expect(response.status()).toBe(201);

	const { id } = await response.json();
	const accessToken = await apiManager.getApiAccessToken(payload.email, payload.password, request);
	return { id, email: payload.email, password: payload.password, accessToken };
}

export async function loginAsAdmin(apiManager: ApiManager, request: APIRequestContext): Promise<string> {
	const admin = getUser("admin_user_1");
	return apiManager.getApiAccessToken(admin.userName, admin.password, request);
}

/* Carts, favorites and specs need a product that exists; the seeded ones are enough because the tests never change them */
export async function getExistingProductId(apiManager: ApiManager, request: APIRequestContext): Promise<string> {
	const response = await apiManager.products().getProducts(request);
	expect(response.status()).toBe(200);

	const { data } = await response.json();
	return data[0].id;
}

/* The first products of the seeded catalog, with their prices, for workflows that buy or browse them */
export async function getExistingProducts(apiManager: ApiManager, request: APIRequestContext, count: number): Promise<Product[]> {
	const response = await apiManager.products().getProducts(request);
	expect(response.status()).toBe(200);

	const { data } = await response.json();
	return data.slice(0, count);
}

/* A billing address the invoice route accepts: it has to be the one /postcode-lookup gives for the postcode */
export async function lookupInvoiceAddress(apiManager: ApiManager, request: APIRequestContext): Promise<PostcodeAddress> {
	const response = await apiManager.postcode().lookupPostcode(request, INVOICE_POSTCODE_QUERY);
	expect(response.status()).toBe(200);
	return response.json();
}

/* Creates a cart and puts the given items in it; the caller remembers the id for its cleanup */
export async function createCartWithItems(apiManager: ApiManager, request: APIRequestContext, items: CartItemPayload[]): Promise<string> {
	const cartResponse = await apiManager.carts().createCart(request);
	expect(cartResponse.status()).toBe(201);
	const { id } = await cartResponse.json();

	for (const item of items) {
		const itemResponse = await apiManager.carts().addItem(request, id, item);
		expect(itemResponse.status()).toBe(200);
	}
	return id;
}
