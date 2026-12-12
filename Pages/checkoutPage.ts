import { Page, Locator, expect } from "@playwright/test";
import { BasePage } from "@pages/basePage";
import type { BillingAddress } from "@interfaces/billingAddress";
import { normalizeText, parsePrice } from "@helpers/textUtils";
import { TranslationManager } from "@translations/TranslationManager";

export interface CartLine {
	name: string;
	quantity: number;
	unitPrice: number;
	linePrice: number;
}

/* Encapsulates the 4-step checkout (/checkout): Cart, Sign in, Billing Address, Payment */
export class CheckoutPage extends BasePage {

	private readonly t = TranslationManager.getInstance();

	constructor(page: Page) {
		super(page);
	}

	selectors = {
		stepLabel: '.steps-indicator .label',
		currentStep: '.steps-indicator li.current .label',
		cartLineTitle: '[data-test="product-title"]',
		cartLineQuantity: '[data-test="product-quantity"]',
		cartLineUnitPrice: '[data-test="product-price"]',
		cartLineTotal: '[data-test="line-price"]',
		cartTotal: '[data-test="cart-total"]',
		proceedFromCart: '[data-test="proceed-1"]',
		proceedFromSignIn: '[data-test="proceed-2"]',
		proceedFromBilling: '[data-test="proceed-3"]',
		country: '[data-test="country"]',
		postalCode: '[data-test="postal_code"]',
		houseNumber: '[data-test="house_number"]',
		street: '[data-test="street"]',
		city: '[data-test="city"]',
		state: '[data-test="state"]',
		paymentMethod: '[data-test="payment-method"]',
		finish: '[data-test="finish"]', // "Check payment" first, then "Confirm" once the payment is accepted
		paymentSuccess: '[data-test="payment-success-message"]',
		orderConfirmation: '#order-confirmation',
	};

	async verifyCheckoutPageIsReached(): Promise<void> {
		await expect(this.page).toHaveURL("/checkout");
		console.log(`✅ Checkout page reached. URL now: ${this.page.url()}`);
	}

	async verifyStepsIndicator(expectedLabels: string[], currentLabel: string): Promise<void> {
		await expect(this.page.locator(this.selectors.stepLabel)).toHaveText(expectedLabels);
		await expect(this.page.locator(this.selectors.currentStep)).toHaveText(currentLabel);
		console.log(`✅ Checkout steps verified, current step: ${currentLabel}`);
	}

	/* ---------- Step 1: Cart ---------- */

	private cartRows(): Locator {
		return this.page.locator('tr').filter({ has: this.page.locator(this.selectors.cartLineTitle) });
	}

	async getCartLines(): Promise<CartLine[]> {
		await expect(this.cartRows().first()).toBeVisible();

		const lines: CartLine[] = [];
		for (const row of await this.cartRows().all()) {
			lines.push({
				name: normalizeText(await row.locator(this.selectors.cartLineTitle).innerText()),
				quantity: Number(await row.locator(this.selectors.cartLineQuantity).inputValue()),
				unitPrice: parsePrice(await row.locator(this.selectors.cartLineUnitPrice).innerText()),
				linePrice: parsePrice(await row.locator(this.selectors.cartLineTotal).innerText()),
			});
		}
		return lines;
	}

	async getCartTotal(): Promise<number> {
		return parsePrice(await this.page.locator(this.selectors.cartTotal).innerText());
	}

	async proceedFromCart(): Promise<void> {
		await this.page.locator(this.selectors.proceedFromCart).click();
		console.log("✅ Proceeded from Cart step");
	}

	/* ---------- Step 2: Sign in ---------- */

	async verifyAlreadyLoggedIn(user: { firstName: string; lastName: string }): Promise<void> {
		const message: string = this.t.get('pages.checkout.sign-in.already', { first_name: user.firstName, last_name: user.lastName });

		await expect(this.page.getByText(message)).toBeVisible();
		console.log(`✅ Sign in step: ${user.firstName} ${user.lastName} is already logged in`);
	}

	async proceedFromSignIn(): Promise<void> {
		await this.page.locator(this.selectors.proceedFromSignIn).click();
		console.log("✅ Proceeded from Sign in step");
	}

	/* ---------- Step 3: Billing address ---------- */

	async fillBillingAddress(address: BillingAddress): Promise<void> {
		const s = this.selectors;
		await this.page.locator(s.country).selectOption(address.country);
		await this.page.locator(s.postalCode).fill(address.postalCode);
		await this.page.locator(s.houseNumber).fill(address.houseNumber);
		await this.page.locator(s.street).fill(address.street);
		await this.page.locator(s.city).fill(address.city);
		await this.page.locator(s.state).fill(address.state);

		console.log(`✅ Billing address filled: ${JSON.stringify(address)}`);
	}

	async proceedFromBilling(): Promise<void> {
		await this.page.locator(this.selectors.proceedFromBilling).click();
		console.log("✅ Proceeded from Billing Address step");
	}

	/* ---------- Step 4: Payment ---------- */

	async selectPaymentMethod(value: string): Promise<void> {
		await this.page.locator(this.selectors.paymentMethod).selectOption(value);
		console.log(`✅ Selected payment method: ${value}`);
	}

	async checkPayment(): Promise<void> {
		await this.page.locator(this.selectors.finish).click();
		console.log("✅ Clicked Check payment");
	}

	async verifyPaymentSuccessful(expectedMessage: string): Promise<void> {
		await expect(this.page.locator(this.selectors.paymentSuccess)).toHaveText(expectedMessage);
		console.log(`✅ ${expectedMessage}`);
	}

	async confirmOrder(): Promise<void> {
		await this.page.locator(this.selectors.finish).click();
		console.log("✅ Clicked Confirm");
	}

	async verifyOrderConfirmed(expectedMessage: RegExp): Promise<void> {
		await expect(this.page.locator(this.selectors.orderConfirmation)).toHaveText(expectedMessage);
		console.log(`✅ Order confirmed: ${(await this.page.locator(this.selectors.orderConfirmation).innerText()).trim()}`);
	}
}
