import type { BillingAddress } from "@interfaces/billingAddress";
import { randomIntBetween } from "@helpers/randomUtils";

export interface PurchaseItem {
	category: string;
	name: string;
	quantity: number;
}

/* Products added to the cart, in order. The unit price is read from each product page at run time. */
export const PURCHASE_ITEMS: PurchaseItem[] = [
	{ category: 'Hand Tools', name: 'Thor Hammer', quantity: 1 },
	{ category: 'Power Tools', name: 'Random Orbit Sander', quantity: 1 },
];

export const CHECKOUT_STEP_LABELS = ['Cart', 'Sign in', 'Billing Address', 'Payment'];

export const CASH_ON_DELIVERY = 'cash-on-delivery'; // option value, not the visible label
export const PAYMENT_SUCCESS_MESSAGE = 'Payment was successful';
export const ORDER_CONFIRMATION_PATTERN = /Thanks for your order! Your invoice number is \S+/;

/* Pune addresses (postal codes 411001-411062); postal code and house number are random on every call */
export function buildPuneBillingAddress(): BillingAddress {
	return {
		country: 'IN',
		postalCode: String(randomIntBetween(411001, 411062)),
		houseNumber: String(randomIntBetween(1, 999)),
		street: 'Amar apex road',
		city: 'Pune',
		state: 'Maharashtra',
	};
}
