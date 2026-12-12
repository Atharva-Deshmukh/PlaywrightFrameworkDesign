import { Page, expect } from "@playwright/test";
import { BasePage } from "@pages/basePage";
import type { ContactMessage } from "@interfaces/contactMessage";
import { TranslationManager } from "@translations/TranslationManager";

/* Encapsulates the contact page (contact us form) */
export class ContactPage extends BasePage {

	private readonly t = TranslationManager.getInstance();

	constructor(page: Page) {
		super(page);
	}

	selectors = {
		heading: 'h3',
		subject: '[data-test="subject"]',
		message: '[data-test="message"]',
		attachment: '[data-test="attachment"]',
		sendButton: '[data-test="contact-submit"]',
		successAlert: '.alert-success',
	};

	async verifyContactPageIsReached(): Promise<void> {
		// Resolved against baseURL (playwright.config.ts)
		await expect(this.page).toHaveURL("/contact");
		await expect(this.page.locator(this.selectors.heading)).toHaveText(this.t.get('pages.contact.title'));

		console.log(`✅ Contact page reached. URL now: ${this.page.url()}`);
	}

	// A logged-in user is greeted by name and only sees subject, message and attachment
	async verifyGreeting(displayName: string): Promise<void> {
		await expect(this.page.getByText(this.t.get('pages.contact.known-user', { name: displayName }))).toBeVisible();
		console.log(`✅ Contact form greets ${displayName}`);
	}

	async fillContactForm(data: ContactMessage): Promise<void> {
		await this.page.locator(this.selectors.subject).selectOption(data.subject);
		await this.page.locator(this.selectors.message).fill(data.message);
		await this.page.locator(this.selectors.attachment).setInputFiles(data.attachmentPath);

		console.log(`✅ Contact form filled (subject: ${data.subject})`);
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
