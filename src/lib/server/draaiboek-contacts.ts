import { CONTACT_PHONE, CONTACT_PHONE_E164, WHATSAPP_URL } from '$lib/site-config';

// Only supply the day-of contacts through the admin and token-protected sheet loads.
export const sheetContacts = [
	{
		name: 'Charlotte',
		phone: '+31 6 20083933',
		tel: '+31620083933',
		whatsapp: 'https://wa.me/31620083933'
	},
	{ name: 'Gijs', phone: CONTACT_PHONE, tel: CONTACT_PHONE_E164, whatsapp: WHATSAPP_URL }
];
