import fs from 'node:fs';
import path from 'node:path';

/**
 * Loads our own English texts (translations/en.json) used by locators and assertions,
 * so tests and page objects never hardcode visible text.
 */
export class TranslationManager {
	private static instance: TranslationManager;
	private readonly translations: Record<string, unknown>;

	private static readonly EN_JSON_PATH = path.join(__dirname, 'en.json');

	private constructor() {
		this.translations = JSON.parse(fs.readFileSync(TranslationManager.EN_JSON_PATH, 'utf-8'));
	}

	public static getInstance(): TranslationManager {
		if (!TranslationManager.instance) {
			TranslationManager.instance = new TranslationManager();
		}
		return TranslationManager.instance;
	}

	/* get('pages.contact.known-user', { name: 'John Doe' }) -> "Hello John Doe, please fill out ..."
	   Fails fast on a missing key, so a typo shows up as a clear error instead of a silent wrong locator.
	*/
	public get(key: string, params: Record<string, string> = {}): string {
		let value: unknown = this.translations;

		for (const part of key.split('.')) {
			value = (value as Record<string, unknown> | undefined)?.[part];
		}
		if (typeof value !== 'string') {
			throw new Error(`Translation key '${key}' not found in en.json`);
		}

		return value.replace(/\{\{\s*(\w+)\s*\}\}/g, (placeholder, name: string) => params[name] ?? placeholder);
	}

	/* Same as get(), without the inline HTML some app texts carry (e.g. <strong>, <span>) */
	public getPlainText(key: string, params: Record<string, string> = {}): string {
		return this.get(key, params).replace(/<[^>]+>/g, '');
	}
}
