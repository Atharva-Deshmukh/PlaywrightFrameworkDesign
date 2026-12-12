import { Page, Locator, expect } from "@playwright/test";
import { LearnLinkKey, ExternalLink, LEARN_AND_EXPLORE_LINKS } from "@testdata/footerData";
import { TranslationManager } from "@translations/TranslationManager";

/* Encapsulates the page footer, shared across all pages.
   Plain class (extends nothing, imports no page) so BasePage can expose it without a circular import. */
export class Footer {

	readonly page: Page;
	readonly t = TranslationManager.getInstance();

	constructor(page: Page) {
		this.page = page;
	}

	private readonly selectors = {
		learnAndExploreSection: '[data-test="footer-explore"]',
		learnCoursesLink: '[data-test="footer-learn-courses"]',
		apiSpectorLink: '[data-test="footer-learn-spector"]',
		githubLink: '[data-test="footer-learn-github"]',
		exploreTitle: '.ptt-explore-title',
	};

	private learnLink(key: LearnLinkKey): Locator {
		const selectorByKey: Record<LearnLinkKey, string> = {
			courses: this.selectors.learnCoursesLink,
			apiSpector: this.selectors.apiSpectorLink,
			github: this.selectors.githubLink,
		};
		return this.page.locator(selectorByKey[key]);
	}

	// Privacy policy, banner credits and version text have no data-test attribute
	get privacyPolicyLink(): Locator {
		return this.page.getByRole('link', { name: this.t.get('footer.privacy-policy') });
	}

	get barnImagesLink(): Locator {
		return this.page.getByRole('link', { name: this.t.get('footer.barn-images') });
	}

	get unsplashLink(): Locator {
		return this.page.getByRole('link', { name: this.t.get('footer.unsplash') });
	}

	get versionText(): Locator {
		return this.page.getByText(/v\d+\.\d+ \| Built/);
	}

	get learnAndExploreSection(): Locator {
		return this.page.locator(this.selectors.learnAndExploreSection);
	}

	// Exact title match, so the card's description text cannot satisfy the check
	async verifyLearnLinkTitleIsVisible(key: LearnLinkKey): Promise<void> {
		const { title } = LEARN_AND_EXPLORE_LINKS[key];
		await expect(
			this.learnLink(key).locator(this.selectors.exploreTitle).getByText(title, { exact: true })
		).toBeVisible();
		console.log(`✅ Footer shows: ${title}`);
	}

	/* Clicks a target="_blank" link and returns the tab it opened.
	   The popup listener is armed before the click so the event cannot be missed.
	*/
	private async clickAndCapturePopup(link: Locator): Promise<Page> {
		const popupPromise = this.page.waitForEvent('popup');
		await link.click();
		return popupPromise;
	}

	/* The external site may redirect (trailing slash, www), so the opened URL only has to start with the expected one */
	private async verifyPopupUrlThenClose(popup: Page, expected: ExternalLink): Promise<void> {
		try {
			await expect(popup).toHaveURL(url => url.href.startsWith(expected.url));
			console.log(`✅ ${expected.title} opened in a new tab: ${popup.url()}`);
		} finally {
			await popup.close();
		}
	}

	async clickLearnLinkAndVerifyNewTab(key: LearnLinkKey): Promise<void> {
		const popup = await this.clickAndCapturePopup(this.learnLink(key));
		await this.verifyPopupUrlThenClose(popup, LEARN_AND_EXPLORE_LINKS[key]);
	}

	/* unsplash.com redirects automated browsers to an anti-bot challenge page, so the opened tab's final URL is not
	   reliable. Instead the link's href and target are asserted, and a new tab must really open.
	*/
	async clickBannerCreditAndVerifyNewTab(link: Locator, expected: ExternalLink): Promise<void> {
		await expect(link).toHaveAttribute('href', expected.url);
		await expect(link).toHaveAttribute('target', '_blank');

		const popup = await this.clickAndCapturePopup(link);
		await popup.close();
		console.log(`✅ ${expected.title} opened in a new tab`);
	}

	async clickPrivacyPolicy(): Promise<void> {
		await this.privacyPolicyLink.click();
		console.log("✅ Clicked Privacy Policy from footer");
	}

	async getVersionText(): Promise<string> {
		return (await this.versionText.innerText()).trim();
	}
}
