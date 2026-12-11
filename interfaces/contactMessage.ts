/* The form is for a logged-in user, so the name and e-mail fields are not shown */
export interface ContactMessage {
	subject: string;
	message: string;
	attachmentPath: string;
}
