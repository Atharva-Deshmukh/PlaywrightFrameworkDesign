import { TranslationManager } from "@translations/TranslationManager";

export type LearnLinkKey = 'courses' | 'apiSpector' | 'github';

export interface ExternalLink {
	title: string;
	url: string;
}

const t = TranslationManager.getInstance();

/* "Learn & Explore" cards in the footer: the visible title and the site each one opens in a new tab */
export const LEARN_AND_EXPLORE_LINKS: Record<LearnLinkKey, ExternalLink> = {
	courses: { title: t.get('footer.learn.courses'), url: 'https://onlinecourses.testsmith.io' },
	apiSpector: { title: t.get('footer.learn.api-spector'), url: 'https://api-spector.dev' },
	github: { title: t.get('footer.learn.github'), url: 'https://github.com/testsmith-io/practice-software-testing' },
};

/* Bottom footer links */
export const PRIVACY_POLICY_PATH = '/privacy';

export const BANNER_CREDIT_LINKS: Record<'barnImages' | 'unsplash', ExternalLink> = {
	barnImages: { title: t.get('footer.barn-images'), url: 'https://unsplash.com/@barnimages' },
	unsplash: { title: t.get('footer.unsplash'), url: 'https://unsplash.com/photos/t5YUoHW6zRo' },
};
