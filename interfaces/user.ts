/* Shapes of the /users endpoints in the Toolshop API swagger */
export interface UserAddress {
	street: string;
	city: string;
	state: string;
	country: string;
	postal_code: string;
}

export interface UserPayload {
	first_name: string;
	last_name: string;
	email: string;
	password: string;
	address?: UserAddress;
	phone?: string;
	dob?: string;
}

/* What the API returns: same as the payload, minus the password */
export interface User extends Omit<UserPayload, "password"> {
	id: string;
	enabled: boolean;
	role: string;
}
