import type { BillingAddress } from "@interfaces/billingAddress";
import { randomIntBetween } from "@helpers/randomUtils";
import { escapeRegExp } from "@helpers/textUtils";
import { TranslationManager } from "@translations/TranslationManager";

const t = TranslationManager.getInstance();

export interface PurchaseItem {
	category: string;
	name: string;
	quantity: number;
}

/* Products added to the cart, in order. The unit price is read from each product page at run time. */
export const PURCHASE_ITEMS: PurchaseItem[] = [
	{ category: t.get('header.menu.hand-tools'), name: 'Thor Hammer', quantity: 1 },
	{ category: t.get('header.menu.power-tools'), name: 'Random Orbit Sander', quantity: 1 },
];

export const CHECKOUT_STEPS = {
	CART: t.get('pages.checkout.cart.title'),
	SIGN_IN: t.get('pages.checkout.sign-in.title'),
	BILLING_ADDRESS: t.get('pages.checkout.address.title'),
	PAYMENT: t.get('pages.checkout.payment.title'),
} as const;

export const CHECKOUT_STEP_LABELS = Object.values(CHECKOUT_STEPS);

export const CASH_ON_DELIVERY = 'cash-on-delivery'; // option value, not the visible label

// This message comes from the payment API response, not from the page templates
export const PAYMENT_SUCCESS_MESSAGE = t.get('pages.checkout.payment.success');

// The invoice number is the only part that changes per order; the sentence's closing period is not required
const INVOICE_PLACEHOLDER = '@@INVOICE@@';
export const ORDER_CONFIRMATION_PATTERN = new RegExp(
	escapeRegExp(t.getPlainText('pages.checkout.payment.confirm', { invoice_number: INVOICE_PLACEHOLDER }).replace(/\.$/, ''))
		.replace(INVOICE_PLACEHOLDER, '\\S+')
);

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
