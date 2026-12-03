/* Shapes of the /products endpoints in the Toolshop API swagger */
export interface ProductPayload {
	name: string;
	description?: string;
	price: number;
	category_id: string;
	brand_id: string;
	product_image_id: string;
	is_location_offer: boolean;
	is_rental: boolean;
	co2_rating?: string;
}

export interface Product {
	id: string;
	name: string;
	description: string;
	price: number;
	is_location_offer: boolean;
	is_rental: boolean;
	in_stock: boolean;
	co2_rating: string;
	is_eco_friendly: boolean;
	brand: { id: string; name: string };
	category: { id: string; name: string };
	product_image: { id: string };
}

/* GET /products and GET /users wrap their results in a page of results */
export interface Paginated<T> {
	current_page: number;
	data: T[];
	from: number | null;
	last_page: number;
	per_page: number;
	to: number | null;
	total: number;
}
