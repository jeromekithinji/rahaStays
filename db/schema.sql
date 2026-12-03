-- Run once in the Neon SQL editor (or via your database provider's SQL console).

-- Every general, corporate, property management and long-stay enquiry.
CREATE TABLE IF NOT EXISTS enquiries (
	id BIGSERIAL PRIMARY KEY,
	form_type TEXT NOT NULL,
	reply_to TEXT NOT NULL,
	payload JSONB NOT NULL,
	created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Newsletter signups, one row per email address.
CREATE TABLE IF NOT EXISTS newsletter_signups (
	id BIGSERIAL PRIMARY KEY,
	email TEXT NOT NULL UNIQUE,
	created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
