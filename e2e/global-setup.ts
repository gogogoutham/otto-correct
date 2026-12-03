/**
 * Runs once before all specs: re-creates the E2E database, applies migrations, loads a
 * small slice of the word bank and creates the test account.
 *
 * The slice is every word-bank entry for the headwords below, so specs get real
 * dictionary data without loading all 10k entries.
 */
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { hash } from '@node-rs/argon2';
import { drizzle } from 'drizzle-orm/postgres-js';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import postgres from 'postgres';
import * as schema from '../src/lib/server/db/schema.js';
import { storeEntries, type StoredEntry } from '../src/lib/server/dictionary/store.js';
import { DATABASE_URL, TEST_USER, TIME_ZONE } from './support/env.js';

export const FIXTURE_HEADWORDS = [
	// Search and add, inflected forms, separable verbs.
	'fahren',
	'kommen',
	'ankommen',
	// Homographs: die Bank (Bänke / Banken), der See / die See.
	'Bank',
	'See',
	// Umlaut-free search: fuer finds für.
	'für',
	// Particle.
	'doch',
	// The "to (a place)" starter group.
	'nach',
	'zu',
	'in',
	'an',
	'auf',
	// The starter prefix meanings of ent- (removal; uncovering; coming into being).
	'entfernen',
	'entkommen',
	'entdecken',
	'entstehen'
];

async function ensureDatabase(url: string) {
	const target = new URL(url);
	const name = decodeURIComponent(target.pathname.slice(1));
	const admin = new URL(url);
	admin.pathname = '/postgres';
	const client = postgres(admin.toString(), { max: 1, onnotice: () => {} });
	try {
		const [row] = await client`select 1 as ok from pg_database where datname = ${name}`;
		if (!row) await client.unsafe(`create database "${name.replace(/"/g, '""')}"`);
	} finally {
		await client.end();
	}
}

export default async function globalSetup() {
	await ensureDatabase(DATABASE_URL);
	const client = postgres(DATABASE_URL, { max: 1, onnotice: () => {} });
	try {
		// Start from nothing: a rerun must not see the last run's users or groups.
		await client.unsafe(`
			drop schema if exists drizzle cascade;
			drop schema public cascade;
			create schema public;`);
		const db = drizzle(client, { schema });
		await migrate(db, { migrationsFolder: './drizzle' });

		const wanted = new Set(FIXTURE_HEADWORDS);
		const entries = gunzipSync(readFileSync('data/wordbank/wordbank.jsonl.gz'))
			.toString('utf8')
			.split('\n')
			.filter(Boolean)
			.map((line) => JSON.parse(line) as StoredEntry)
			.filter((e) => wanted.has(e.headword));
		await storeEntries(db, entries, { fetchedOnDemand: false });

		await client`
			insert into "user" (username, password_hash, time_zone)
			values (${TEST_USER.username}, ${await hash(TEST_USER.password)}, ${TIME_ZONE})`;
	} finally {
		await client.end();
	}
}
