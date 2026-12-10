import path from "path";
import type { ContactMessage } from "@interfaces/contactMessage";

export const CONTACT_MESSAGE: ContactMessage = {
	firstName: 'Atharva',
	lastName: 'Deshmukh',
	email: 'atharva.deshmukh@gmail.com',
	subject: 'customer-service', // option value, not the visible label
	message: 'Hello team, I would like to know more about the rental options for heavy equipment. Please get back to me.',
	attachmentPath: path.resolve(__dirname, '..', 'Files', 'Empty.txt'), // the form only accepts empty .txt files
};

export const CONTACT_SUCCESS_MESSAGE = 'Thanks for your message! We will contact you shortly.';
