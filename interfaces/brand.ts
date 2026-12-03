/* Shapes of the /brands endpoints in the Toolshop API swagger */
export interface BrandPayload {
	name: string;
	slug: string;
}

export interface Brand extends BrandPayload {
	id: string;
}
