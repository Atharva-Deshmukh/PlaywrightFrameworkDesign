export type LearnLinkKey = 'courses' | 'apiSpector' | 'github';

export interface ExternalLink {
	title: string;
	url: string;
}

/* "Learn & Explore" cards in the footer: the visible title and the site each one opens in a new tab */
export const LEARN_AND_EXPLORE_LINKS: Record<LearnLinkKey, ExternalLink> = {
	courses: { title: 'Learn Test Automation', url: 'https://onlinecourses.testsmith.io' },
	apiSpector: { title: 'API Spector', url: 'https://api-spector.dev' },
	github: { title: 'GitHub', url: 'https://github.com/testsmith-io/practice-software-testing' },
};

/* Bottom footer links */
export const PRIVACY_POLICY_PATH = '/privacy';

export const BANNER_CREDIT_LINKS: Record<'barnImages' | 'unsplash', ExternalLink> = {
	barnImages: { title: 'Barn Images', url: 'https://unsplash.com/@barnimages' },
	unsplash: { title: 'Unsplash', url: 'https://unsplash.com/photos/t5YUoHW6zRo' },
};
