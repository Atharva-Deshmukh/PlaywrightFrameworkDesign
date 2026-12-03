/* Shapes of the /invoices endpoints in the Toolshop API swagger */
export type PaymentMethod = "bank-transfer" | "cash-on-delivery" | "credit-card" | "buy-now-pay-later" | "gift-card";

export type InvoiceStatus = "AWAITING_FULFILLMENT" | "ON_HOLD" | "AWAITING_SHIPMENT" | "SHIPPED" | "COMPLETED";

export interface InvoicePayload {
	billing_street: string;
	billing_city: string;
	billing_state: string;
	billing_country: string;
	billing_postal_code: string;
	payment_method: PaymentMethod;
	cart_id: string;
	payment_details: Record<string, unknown>;
}

/* A guest has no account, so the invoice carries the guest's name and e-mail instead */
export interface GuestInvoicePayload extends InvoicePayload {
	guest_email: string;
	guest_first_name: string;
	guest_last_name: string;
}

export interface Invoice {
	id: string;
	invoice_number: string;
	user_id: string | null;
	billing_street: string;
	billing_city: string;
	billing_state: string;
	billing_country: string;
	billing_postal_code: string;
	subtotal: number;
	total: number;
	status: InvoiceStatus;
	status_message: string | null;
	invoicelines: { id: string; product_id: string; quantity: number; unit_price: number }[];
}
