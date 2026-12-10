import { Page, expect } from "@playwright/test";
import { BasePage } from "@pages/basePage";
import type { ContactMessage } from "@interfaces/contactMessage";

/* Encapsulates the contact page (contact us form) */
export class ContactPage extends BasePage {

	constructor(page: Page) {
		super(page);
	}

	selectors = {
		heading: 'h3',
		firstName: '[data-test="first-name"]',
		lastName: '[data-test="last-name"]',
		email: '[data-test="email"]',
		subject: '[data-test="subject"]',
		message: '[data-test="message"]',
		attachment: '[data-test="attachment"]',
		sendButton: '[data-test="contact-submit"]',
		successAlert: '.alert-success',
	};

	async verifyContactPageIsReached(): Promise<void> {
		// Resolved against baseURL (playwright.config.ts)
		await expect(this.page).toHaveURL("/contact");
		await expect(this.page.locator(this.selectors.heading)).toHaveText("Contact");

		console.log(`✅ Contact page reached. URL now: ${this.page.url()}`);
	}

	async fillContactForm(data: ContactMessage): Promise<void> {
		await this.page.locator(this.selectors.firstName).fill(data.firstName);
		await this.page.locator(this.selectors.lastName).fill(data.lastName);
		await this.page.locator(this.selectors.email).fill(data.email);
		await this.page.locator(this.selectors.subject).selectOption(data.subject);
		await this.page.locator(this.selectors.message).fill(data.message);
		await this.page.locator(this.selectors.attachment).setInputFiles(data.attachmentPath);

		console.log(`✅ Contact form filled for ${data.firstName} ${data.lastName}`);
	}

	async clickSend(): Promise<void> {
		await this.page.locator(this.selectors.sendButton).click();
		console.log("✅ Clicked Send on contact form");
	}

	// The form is replaced by the alert once the submission succeeds
	async verifySubmissionSuccess(expectedMessage: string): Promise<void> {
		const alert = this.page.locator(this.selectors.successAlert);

		await expect(alert).toBeVisible();
		await expect(alert).toContainText(expectedMessage);
		await expect(this.page.locator(this.selectors.sendButton)).toBeHidden();

		console.log(`✅ Contact submission confirmed: ${expectedMessage}`);
	}
}
