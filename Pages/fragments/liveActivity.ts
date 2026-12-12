import { Page, Locator, expect } from "@playwright/test";
import { APP_CONSTANTS } from "@constants/appConstants";
import { TranslationManager } from "@translations/TranslationManager";

/* Encapsulates the "Show live shop activity" widget (live sales stream), shared across all pages.
   Plain class (extends nothing, imports no page) so BasePage can expose it without a circular import. */
export class LiveActivity {

	readonly page: Page;
	readonly waits = APP_CONSTANTS.TIMEOUTS;
	readonly t = TranslationManager.getInstance();

	constructor(page: Page) {
		this.page = page;
	}

	private readonly selectors = {
		toggleButton: '[data-test="live-activity-toggle"]',
		activityWindow: '[data-test="live-activity-window"]',
		closeButton: '[data-test="live-activity-close"]',
		salesCount: '[data-test="live-activity-count"]',
		revenue: '[data-test="live-activity-revenue"]',
		activityItem: '[data-test="live-activity-item"]',
		clearButton: '[data-test="live-activity-clear"]',
		header: '.live-header',
		statusDot: '[data-test="live-activity-status"]',
		badge: '[data-test="live-activity-badge"]',
	};

	get activityWindow(): Locator {
		return this.page.locator(this.selectors.activityWindow);
	}

	get activityItems(): Locator {
		return this.page.locator(this.selectors.activityItem);
	}

	// The same toggle button opens and closes the window (its aria-label flips Show/Hide)
	async open(): Promise<void> {
		if (await this.activityWindow.isVisible()) return;
		await this.page.locator(this.selectors.toggleButton).click();
		await this.activityWindow.waitFor({ state: 'visible', timeout: this.waits.SHORT });
		console.log("✅ Opened live shop activity");
	}

	async close(): Promise<void> {
		await this.page.locator(this.selectors.closeButton).click();
		await this.activityWindow.waitFor({ state: 'hidden', timeout: this.waits.SHORT });
		console.log("✅ Closed live shop activity");
	}

	async clear(): Promise<void> {
		await this.page.locator(this.selectors.clearButton).click();
		console.log("✅ Cleared live shop activity");
	}

	async getSalesCount(): Promise<number> {
		return Number((await this.page.locator(this.selectors.salesCount).innerText()).trim());
	}

	async getRevenueText(): Promise<string> {
		return (await this.page.locator(this.selectors.revenue).innerText()).trim();
	}

	async verifyHeaderIsVisible(): Promise<void> {
		const header = this.page.locator(this.selectors.header);

		await expect(header).toBeVisible();
		await expect(header).toContainText(this.t.get('live-activity.title'));
		await expect(header.locator(this.selectors.statusDot)).toBeVisible();
		await expect(header.locator(this.selectors.closeButton)).toBeVisible();
		console.log("✅ Live activity header is visible");
	}

	// The feed is silent for the first few seconds after opening (and after Clear), so poll instead of sleeping a fixed time
	async verifySalesCountIsPositive(): Promise<void> {
		await expect.poll(() => this.getSalesCount(), { timeout: this.waits.DEFAULT }).toBeGreaterThan(0);
		await expect(this.activityItems.first()).toBeVisible();
		console.log(`✅ Live sales seen: ${await this.getSalesCount()}`);
	}

	// Brief by design: the next incoming sale replaces the 0, so assert straight after clicking Clear
	async verifySalesCountIsZero(): Promise<void> {
		await expect(this.page.locator(this.selectors.salesCount)).toHaveText("0", { timeout: this.waits.SMALL });
		console.log("✅ Sales count reset to 0 after clearing the feed");
	}

	/* The badge only exists while the window is closed and shows how many sales the feed held at the moment it
	   was closed (the stream pauses meanwhile). Closing right after Clear leaves it empty, so callers must let a
	   new sale arrive first. */
	async verifyBadgeCountIsPositive(): Promise<void> {
		const badge = this.page.locator(this.selectors.badge);

		await expect(badge).toBeVisible({ timeout: this.waits.SHORT });
		await expect.poll(async () => Number((await badge.innerText()).trim()), { timeout: this.waits.SHORT }).toBeGreaterThan(0);
		console.log(`✅ Live activity badge shows ${(await badge.innerText()).trim()}`);
	}
}
