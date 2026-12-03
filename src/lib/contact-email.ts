import { Resend } from 'resend'

import { ENQUIRY_SUBJECTS, PREFERRED_LOCATIONS } from '@/data/contact'
import {
	BUDGET_RANGES,
	CONTACT_METHODS,
	HAS_PROPERTY_OPTIONS,
	OWNER_ROLES,
	PROPERTY_STATUS_OPTIONS,
	PROPERTY_TYPES,
	SUPPORT_OPTIONS,
	TIMELINE_OPTIONS,
} from '@/data/property-enquiry'
import { type Database, getDatabase } from '@/lib/database'

export type ContactFormResult =
	| { ok: true }
	| { ok: false; error: string }

type FormField = [string, string]

interface SubmissionEmail {
	formType: string
	subject: string
	replyTo: string
	fields: FormField[]
}

const NEWSLETTER_FORM_TYPE = 'Newsletter Signup'

const FROM_EMAIL =
	process.env.CONTACT_FROM_EMAIL ?? 'Raha Stays <onboarding@resend.dev>'

const CONTACT_RECIPIENTS = [
	'kithinjijerome@gmail.com',
	'wanjikuhk@gmail.com',
	'hello.rahastays@gmail.com',
	'bookings@rahalink.com',
]

function getString (formData: FormData, key: string) {
	const value = formData.get(key)
	return typeof value === 'string' ? value.trim() : ''
}

function getStrings (formData: FormData, key: string) {
	return formData
		.getAll(key)
		.filter((value): value is string => typeof value === 'string')
		.map((value) => value.trim())
		.filter(Boolean)
}

function labelFor (
	options: { value: string; label: string }[],
	value: string,
) {
	return options.find((option) => option.value === value)?.label ?? value
}

function labelsFor (
	options: { value: string; label: string }[],
	values: string[],
) {
	return values.map((value) => labelFor(options, value)).join(', ')
}

function formatLines (fields: FormField[]) {
	return fields
		.filter(([, value]) => Boolean(value))
		.map(([label, value]) => `${label}: ${value}`)
		.join('\n')
}

async function saveSubmission (
	database: Database,
	{ formType, replyTo, fields }: SubmissionEmail,
) {
	if (formType === NEWSLETTER_FORM_TYPE) {
		await database`
			INSERT INTO newsletter_signups (email)
			VALUES (${replyTo})
			ON CONFLICT (email) DO NOTHING
		`
		return
	}

	const payload = Object.fromEntries(
		fields.filter(([, value]) => Boolean(value)),
	)

	await database`
		INSERT INTO enquiries (form_type, reply_to, payload)
		VALUES (${formType}, ${replyTo}, ${JSON.stringify(payload)}::jsonb)
	`
}

/**
 * Saves a submission to the database, then emails it to the team.
 *
 * The database is the main record. If saving fails, the email is still
 * sent. If sending fails but the database saved the submission, the user
 * still sees success.
 *
 * @param submission - The form type, reply address, subject and form fields.
 * @returns The outcome shown to the user.
 */
async function sendEmail ({
	formType,
	subject,
	replyTo,
	fields,
}: SubmissionEmail): Promise<ContactFormResult> {
	const apiKey = process.env.RESEND_API_KEY
	const database = getDatabase()
	let isSaved = false

	if (database) {
		try {
			await saveSubmission(database, { formType, subject, replyTo, fields })
			isSaved = true
		} catch (error) {
			console.error('Could not save form submission to the database', error)
		}
	} else {
		console.warn('DATABASE_URL is not set, so the submission was not saved.')
	}

	if (!apiKey) {
		return isSaved
			? { ok: true }
			: {
					ok: false,
					error:
						'Email is not configured yet. Please try WhatsApp or email us directly.',
				}
	}

	const resend = new Resend(apiKey)
	const { error } = await resend.emails.send({
		from: FROM_EMAIL,
		to: CONTACT_RECIPIENTS,
		replyTo,
		subject,
		text: formatLines(fields),
	})

	if (error) {
		console.error('Could not send form notification email', error)

		return isSaved
			? { ok: true }
			: {
					ok: false,
					error:
						'Something went wrong sending your message. Please try again.',
				}
	}

	return { ok: true }
}

export async function sendGeneralEnquiry (
	formData: FormData,
): Promise<ContactFormResult> {
	const fullName = getString(formData, 'fullName')
	const email = getString(formData, 'email')
	const phone = getString(formData, 'phone')
	const subjectValue = getString(formData, 'subject')
	const message = getString(formData, 'message')

	if (!fullName || !email || !subjectValue || !message) {
		return { ok: false, error: 'Please complete all required fields.' }
	}

	const subjectLabel = labelFor(ENQUIRY_SUBJECTS, subjectValue)

	return sendEmail({
		formType: 'General Enquiry',
		subject: `General Enquiry — ${subjectLabel}`,
		replyTo: email,
		fields: [
			['Form', 'General Enquiry'],
			['Name', fullName],
			['Email', email],
			['Phone / WhatsApp', phone],
			['Subject', subjectLabel],
			['Message', message],
		],
	})
}

export async function sendCorporateEnquiry (
	formData: FormData,
): Promise<ContactFormResult> {
	const companyName = getString(formData, 'companyName')
	const contactPerson = getString(formData, 'contactPerson')
	const email = getString(formData, 'email')
	const telephone = getString(formData, 'telephone')
	const guests = getString(formData, 'guests')
	const preferredLocation = getString(formData, 'preferredLocation')
	const expectedArrival = getString(formData, 'expectedArrival')
	const duration = getString(formData, 'duration')
	const apartments = getString(formData, 'apartments')
	const requirements = getString(formData, 'requirements')

	if (!companyName || !contactPerson || !email) {
		return { ok: false, error: 'Please complete all required fields.' }
	}

	const locationLabel = preferredLocation
		? labelFor(PREFERRED_LOCATIONS, preferredLocation)
		: ''

	return sendEmail({
		formType: 'Corporate Accommodation Enquiry',
		subject: `Corporate Enquiry — ${companyName}`,
		replyTo: email,
		fields: [
			['Form', 'Corporate Accommodation Enquiry'],
			['Company', companyName],
			['Contact Person', contactPerson],
			['Email', email],
			['Telephone', telephone],
			['Number of Guests', guests],
			['Preferred Location', locationLabel],
			['Expected Arrival', expectedArrival],
			['Duration', duration],
			['Apartments Required', apartments],
			['Additional Requirements', requirements],
		],
	})
}

export async function sendPropertyEnquiry (
	formData: FormData,
): Promise<ContactFormResult> {
	const fullName = getString(formData, 'fullName')
	const email = getString(formData, 'email')
	const phone = getString(formData, 'phone')
	const basedIn = getString(formData, 'basedIn')
	const ownerRole = getString(formData, 'ownerRole')
	const support = getStrings(formData, 'support')
	const hasProperty = getString(formData, 'hasProperty')
	const location = getString(formData, 'location')
	const propertyType = getString(formData, 'propertyType')
	const bedrooms = getString(formData, 'bedrooms')
	const propertyStatus = getString(formData, 'propertyStatus')
	const timeline = getString(formData, 'timeline')
	const goals = getString(formData, 'goals')
	const budget = getString(formData, 'budget')
	const rentalIncome = getString(formData, 'rentalIncome')
	const contactMethod = getString(formData, 'contactMethod')
	const preferredTime = getString(formData, 'preferredTime')
	const consent = getString(formData, 'consent')

	if (
		!fullName ||
		!email ||
		!phone ||
		support.length === 0 ||
		!propertyStatus ||
		!location ||
		!timeline ||
		consent !== 'yes'
	) {
		return { ok: false, error: 'Please complete all required fields.' }
	}

	return sendEmail({
		formType: 'Property Management Enquiry',
		subject: `Property Management Enquiry — ${fullName}`,
		replyTo: email,
		fields: [
			['Form', 'Property Management Enquiry'],
			['Full name', fullName],
			['Email', email],
			['Phone / WhatsApp', phone],
			['Based in', basedIn],
			[
				'Owner / Investor / Representative',
				labelFor(OWNER_ROLES, ownerRole),
			],
			['Support needed', labelsFor(SUPPORT_OPTIONS, support)],
			[
				'Already have a property',
				labelFor(HAS_PROPERTY_OPTIONS, hasProperty),
			],
			['Property location', location],
			['Property type', labelFor(PROPERTY_TYPES, propertyType)],
			['Bedrooms or units', bedrooms],
			[
				'Current status',
				labelFor(PROPERTY_STATUS_OPTIONS, propertyStatus),
			],
			['Timeline', labelFor(TIMELINE_OPTIONS, timeline)],
			['Goals', goals],
			['Budget', labelFor(BUDGET_RANGES, budget)],
			['Currently earning rental income', rentalIncome],
			[
				'Preferred contact method',
				labelFor(CONTACT_METHODS, contactMethod),
			],
			['Preferred contact time', preferredTime],
			['Consent', 'Yes'],
		],
	})
}

const LONG_STAY_LENGTHS = [
	{ value: '2-weeks', label: '2 weeks' },
	{ value: '1-month', label: '1 month' },
	{ value: '2-3-months', label: '2–3 months' },
	{ value: '3-plus-months', label: '3+ months' },
]

const LONG_STAY_BOOKING_TYPES = [
	{ value: 'individual', label: 'Individual' },
	{ value: 'corporate', label: 'Corporate' },
]

export async function sendLongStayEnquiry (
	formData: FormData,
): Promise<ContactFormResult> {
	const bookingType = getString(formData, 'bookingType')
	const fullName = getString(formData, 'fullName')
	const companyName = getString(formData, 'companyName')
	const email = getString(formData, 'email')
	const phone = getString(formData, 'phone')
	const lengthOfStay = getString(formData, 'lengthOfStay')
	const message = getString(formData, 'message')

	if (!bookingType || !fullName || !email || !lengthOfStay) {
		return { ok: false, error: 'Please complete all required fields.' }
	}

	if (bookingType === 'corporate' && !companyName) {
		return { ok: false, error: 'Please enter your company name.' }
	}

	return sendEmail({
		formType: 'Long-Stay Rate Request',
		subject: `Long-Stay Rate Request — ${fullName}`,
		replyTo: email,
		fields: [
			['Form', 'Long-Stay Rate Request'],
			['Booking type', labelFor(LONG_STAY_BOOKING_TYPES, bookingType)],
			['Full name', fullName],
			['Company name', companyName],
			['Email', email],
			['Phone / WhatsApp', phone],
			['Length of stay', labelFor(LONG_STAY_LENGTHS, lengthOfStay)],
			['Message', message],
		],
	})
}

export async function sendNewsletterSignup (
	formData: FormData,
): Promise<ContactFormResult> {
	const email = getString(formData, 'email')

	if (!email) {
		return { ok: false, error: 'Please enter your email address.' }
	}

	return sendEmail({
		formType: NEWSLETTER_FORM_TYPE,
		subject: `Newsletter Signup — ${email}`,
		replyTo: email,
		fields: [
			['Form', 'Newsletter Signup'],
			['Email', email],
		],
	})
}
