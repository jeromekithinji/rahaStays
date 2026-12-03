import { neon } from '@neondatabase/serverless'

export type Database = ReturnType<typeof neon>

let cachedDatabase: Database | null = null

/**
 * Returns a Neon Postgres client when `DATABASE_URL` is configured.
 *
 * @returns The database client, or `null` when no connection string is set.
 *
 * @example
 * const database = getDatabase()
 * if (database) {
 * 	await database`SELECT 1`
 * }
 */
export function getDatabase (): Database | null {
	const connectionString = process.env.DATABASE_URL

	if (!connectionString) {
		return null
	}

	cachedDatabase ??= neon(connectionString)

	return cachedDatabase
}
