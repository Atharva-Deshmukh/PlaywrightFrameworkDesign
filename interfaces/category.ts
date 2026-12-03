/* Shapes of the /categories endpoints in the Toolshop API swagger */
export interface CategoryPayload {
	name: string;
	slug: string;
	parent_id?: string | null;
}

export interface Category {
	id: string;
	name: string;
	slug: string;
	parent_id: string | null;
	sub_categories?: Category[];
}
