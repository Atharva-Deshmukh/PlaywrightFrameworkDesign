import type { BrandPayload, CategoryPayload, GuestInvoicePayload, InvoicePayload, ProductPayload, UserPayload } from "@interfaces";

/*  Payload builders for the API tests. Every call returns unique values (slugs and emails must be unique
    on the server), so parallel workers and reruns never collide. The "api-auto" prefix marks data these
    tests created, which makes leftovers easy to spot if a run is killed before its cleanup.
*/
function uniqueSuffix(): string {
	return `${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
}

export function buildBrandPayload(overrides: Partial<BrandPayload> = {}): BrandPayload {
	const suffix = uniqueSuffix();
	return { name: `API Auto Brand ${suffix}`, slug: `api-auto-brand-${suffix}`, ...overrides };
}

export function buildCategoryPayload(overrides: Partial<CategoryPayload> = {}): CategoryPayload {
	const suffix = uniqueSuffix();
	return { name: `API Auto Category ${suffix}`, slug: `api-auto-category-${suffix}`, parent_id: null, ...overrides };
}

/* brandId, categoryId and imageId must exist already: a product cannot be created without them */
export function buildProductPayload(
	brandId: string,
	categoryId: string,
	imageId: string,
	overrides: Partial<ProductPayload> = {}
): ProductPayload {
	return {
		name: `API Auto Product ${uniqueSuffix()}`,
		description: "Created by an API automation test",
		price: 12.5,
		brand_id: brandId,
		category_id: categoryId,
		product_image_id: imageId,
		is_location_offer: false,
		is_rental: false,
		co2_rating: "B",
		...overrides,
	};
}

/* Registered users cannot be told apart from real ones by the server, so the e-mail carries the marker */
export const API_USER_PASSWORD = "Str0ng!Passw0rd#2026";

export function buildUserPayload(overrides: Partial<UserPayload> = {}): UserPayload {
	return {
		first_name: "Api",
		last_name: "Automation",
		email: `api-auto-user-${uniqueSuffix()}@example.com`,
		password: API_USER_PASSWORD,
		phone: "0612345678",
		dob: "1990-01-01",
		address: { street: "1 Test Street", city: "Testville", state: "TS", country: "NL", postal_code: "1234AB" },
		...overrides,
	};
}

/* The API checks an invoice address against /postcode-lookup, so a test asks the lookup first and builds the address from its answer */
export const INVOICE_POSTCODE_QUERY = { country: "NL", postcode: "1012LG", house_number: "1" };

export interface PostcodeAddress {
	street: string;
	house_number: string;
	city: string;
	state: string;
	country: string;
	postcode: string;
}

export function buildInvoicePayload(address: PostcodeAddress, cartId: string, overrides: Partial<InvoicePayload> = {}): InvoicePayload {
	return {
		billing_street: `${address.street} ${address.house_number}`,
		billing_city: address.city,
		billing_state: address.state,
		billing_country: address.country,
		billing_postal_code: address.postcode,
		payment_method: "cash-on-delivery",
		cart_id: cartId,
		payment_details: {},
		...overrides,
	};
}

export function buildGuestInvoicePayload(address: PostcodeAddress, cartId: string, overrides: Partial<GuestInvoicePayload> = {}): GuestInvoicePayload {
	return {
		...buildInvoicePayload(address, cartId),
		guest_email: `api-auto-guest-${uniqueSuffix()}@example.com`,
		guest_first_name: "Api",
		guest_last_name: "Guest",
		...overrides,
	};
}
