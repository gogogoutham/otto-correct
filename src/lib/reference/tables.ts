/**
 * Built-in reference tables: pronouns, articles, adjective endings and numbers.
 *
 * Static, read-only data shown on the /reference pages. These are not cards and live
 * outside the database.
 */

export const CASES = ['nominative', 'accusative', 'dative', 'genitive'] as const;
export type Case = (typeof CASES)[number];
export const CASE_LABEL: Record<Case, string> = {
	nominative: 'Nom',
	accusative: 'Akk',
	dative: 'Dat',
	genitive: 'Gen'
};

export const GENDERS = ['masculine', 'feminine', 'neuter', 'plural'] as const;
export type Gender = (typeof GENDERS)[number];
export const GENDER_LABEL: Record<Gender, string> = {
	masculine: 'masc.',
	feminine: 'fem.',
	neuter: 'neut.',
	plural: 'plural'
};

/** A case × gender/plural grid. `null` marks a cell that has no form (ein has no plural). */
export type CaseGenderGrid = Record<Case, Record<Gender, string | null>>;

/** Builds a grid from rows written in Nom/Akk/Dat/Gen × m/f/n/pl order. */
function grid(rows: [Case, (string | null)[]][]): CaseGenderGrid {
	return Object.fromEntries(
		rows.map(([c, cells]) => [c, Object.fromEntries(GENDERS.map((g, i) => [g, cells[i]]))])
	) as CaseGenderGrid;
}

// ---------------------------------------------------------------------------
// Articles
// ---------------------------------------------------------------------------

export const definiteArticle = grid([
	['nominative', ['der', 'die', 'das', 'die']],
	['accusative', ['den', 'die', 'das', 'die']],
	['dative', ['dem', 'der', 'dem', 'den']],
	['genitive', ['des', 'der', 'des', 'der']]
]);

export const indefiniteArticle = grid([
	['nominative', ['ein', 'eine', 'ein', null]],
	['accusative', ['einen', 'eine', 'ein', null]],
	['dative', ['einem', 'einer', 'einem', null]],
	['genitive', ['eines', 'einer', 'eines', null]]
]);

export const negativeArticle = grid([
	['nominative', ['kein', 'keine', 'kein', 'keine']],
	['accusative', ['keinen', 'keine', 'kein', 'keine']],
	['dative', ['keinem', 'keiner', 'keinem', 'keinen']],
	['genitive', ['keines', 'keiner', 'keines', 'keiner']]
]);

// ---------------------------------------------------------------------------
// Pronouns
// ---------------------------------------------------------------------------

export interface PersonalPronoun {
	person: string;
	nominative: string;
	accusative: string;
	dative: string;
	genitive: string;
}

export const personalPronouns: PersonalPronoun[] = [
	{ person: '1st sg.', nominative: 'ich', accusative: 'mich', dative: 'mir', genitive: 'meiner' },
	{ person: '2nd sg.', nominative: 'du', accusative: 'dich', dative: 'dir', genitive: 'deiner' },
	{ person: '3rd sg. m.', nominative: 'er', accusative: 'ihn', dative: 'ihm', genitive: 'seiner' },
	{ person: '3rd sg. f.', nominative: 'sie', accusative: 'sie', dative: 'ihr', genitive: 'ihrer' },
	{ person: '3rd sg. n.', nominative: 'es', accusative: 'es', dative: 'ihm', genitive: 'seiner' },
	{ person: '1st pl.', nominative: 'wir', accusative: 'uns', dative: 'uns', genitive: 'unser' },
	{ person: '2nd pl.', nominative: 'ihr', accusative: 'euch', dative: 'euch', genitive: 'euer' },
	{ person: '3rd pl.', nominative: 'sie', accusative: 'sie', dative: 'ihnen', genitive: 'ihrer' },
	{ person: 'formal', nominative: 'Sie', accusative: 'Sie', dative: 'Ihnen', genitive: 'Ihrer' }
];

export interface PossessiveStem {
	person: string;
	/** The personal pronoun it belongs to. */
	pronoun: string;
	stem: string;
	/** The stem before an ending, where it changes (euer → eure). */
	inflectedStem?: string;
}

export const possessiveStems: PossessiveStem[] = [
	{ person: '1st sg.', pronoun: 'ich', stem: 'mein' },
	{ person: '2nd sg.', pronoun: 'du', stem: 'dein' },
	{ person: '3rd sg. m.', pronoun: 'er', stem: 'sein' },
	{ person: '3rd sg. f.', pronoun: 'sie', stem: 'ihr' },
	{ person: '3rd sg. n.', pronoun: 'es', stem: 'sein' },
	{ person: '1st pl.', pronoun: 'wir', stem: 'unser' },
	{ person: '2nd pl.', pronoun: 'ihr', stem: 'euer', inflectedStem: 'eur' },
	{ person: '3rd pl.', pronoun: 'sie', stem: 'ihr' },
	{ person: 'formal', pronoun: 'Sie', stem: 'Ihr' }
];

/** Possessives take the endings of kein: mein, meine, meinen, meinem, meines, meiner. */
export function possessiveGrid(stem: string, inflectedStem = stem): CaseGenderGrid {
	return Object.fromEntries(
		CASES.map((c) => [
			c,
			Object.fromEntries(
				GENDERS.map((g) => {
					const ending = negativeArticle[c][g]!.slice('kein'.length);
					return [g, ending ? inflectedStem + ending : stem];
				})
			)
		])
	) as CaseGenderGrid;
}

export const possessiveExample = possessiveGrid('mein');

export interface ReflexivePronoun {
	person: string;
	accusative: string;
	dative: string;
}

export const reflexivePronouns: ReflexivePronoun[] = [
	{ person: 'ich', accusative: 'mich', dative: 'mir' },
	{ person: 'du', accusative: 'dich', dative: 'dir' },
	{ person: 'er / sie / es', accusative: 'sich', dative: 'sich' },
	{ person: 'wir', accusative: 'uns', dative: 'uns' },
	{ person: 'ihr', accusative: 'euch', dative: 'euch' },
	{ person: 'sie / Sie', accusative: 'sich', dative: 'sich' }
];

export const relativePronouns = grid([
	['nominative', ['der', 'die', 'das', 'die']],
	['accusative', ['den', 'die', 'das', 'die']],
	['dative', ['dem', 'der', 'dem', 'denen']],
	['genitive', ['dessen', 'deren', 'dessen', 'deren']]
]);

// ---------------------------------------------------------------------------
// Adjective endings
// ---------------------------------------------------------------------------

export interface AdjectiveDeclension {
	id: 'strong' | 'weak' | 'mixed';
	title: string;
	/** When this pattern applies. */
	when: string;
	endings: CaseGenderGrid;
	/** The same grid with gut + a noun, e.g. "guter Mann". */
	examples: CaseGenderGrid;
}

export const adjectiveDeclensions: AdjectiveDeclension[] = [
	{
		id: 'strong',
		title: 'Strong',
		when: 'No article, or after a word with no ending (zwei, viel, wenig, etwas). The adjective shows the case and gender itself.',
		endings: grid([
			['nominative', ['-er', '-e', '-es', '-e']],
			['accusative', ['-en', '-e', '-es', '-e']],
			['dative', ['-em', '-er', '-em', '-en']],
			['genitive', ['-en', '-er', '-en', '-er']]
		]),
		examples: grid([
			['nominative', ['guter Wein', 'gute Milch', 'gutes Brot', 'gute Leute']],
			['accusative', ['guten Wein', 'gute Milch', 'gutes Brot', 'gute Leute']],
			['dative', ['gutem Wein', 'guter Milch', 'gutem Brot', 'guten Leuten']],
			['genitive', ['guten Weines', 'guter Milch', 'guten Brotes', 'guter Leute']]
		])
	},
	{
		id: 'weak',
		title: 'Weak',
		when: 'After der, die, das and words that decline like them (dieser, jeder, welcher, alle). The article already shows the case.',
		endings: grid([
			['nominative', ['-e', '-e', '-e', '-en']],
			['accusative', ['-en', '-e', '-e', '-en']],
			['dative', ['-en', '-en', '-en', '-en']],
			['genitive', ['-en', '-en', '-en', '-en']]
		]),
		examples: grid([
			['nominative', ['der gute Wein', 'die gute Milch', 'das gute Brot', 'die guten Leute']],
			['accusative', ['den guten Wein', 'die gute Milch', 'das gute Brot', 'die guten Leute']],
			['dative', ['dem guten Wein', 'der guten Milch', 'dem guten Brot', 'den guten Leuten']],
			['genitive', ['des guten Weines', 'der guten Milch', 'des guten Brotes', 'der guten Leute']]
		])
	},
	{
		id: 'mixed',
		title: 'Mixed',
		when: 'After ein, kein and the possessives (mein, dein, …). Strong where the article has no ending (ein Wein, ein Brot), weak everywhere else. The plural column applies to kein and the possessives, since ein has no plural.',
		endings: grid([
			['nominative', ['-er', '-e', '-es', '-en']],
			['accusative', ['-en', '-e', '-es', '-en']],
			['dative', ['-en', '-en', '-en', '-en']],
			['genitive', ['-en', '-en', '-en', '-en']]
		]),
		examples: grid([
			['nominative', ['ein guter Wein', 'eine gute Milch', 'ein gutes Brot', 'keine guten Leute']],
			[
				'accusative',
				['einen guten Wein', 'eine gute Milch', 'ein gutes Brot', 'keine guten Leute']
			],
			[
				'dative',
				['einem guten Wein', 'einer guten Milch', 'einem guten Brot', 'keinen guten Leuten']
			],
			[
				'genitive',
				['eines guten Weines', 'einer guten Milch', 'eines guten Brotes', 'keiner guten Leute']
			]
		])
	}
];

// ---------------------------------------------------------------------------
// Numbers
// ---------------------------------------------------------------------------

export interface NumberWord {
	value: string;
	german: string;
	note?: string;
}

export const cardinals: NumberWord[] = [
	{ value: '0', german: 'null' },
	{ value: '1', german: 'eins', note: 'ein / eine before a noun' },
	{ value: '2', german: 'zwei', note: 'zwo when spoken, to avoid mishearing drei' },
	{ value: '3', german: 'drei' },
	{ value: '4', german: 'vier' },
	{ value: '5', german: 'fünf' },
	{ value: '6', german: 'sechs' },
	{ value: '7', german: 'sieben' },
	{ value: '8', german: 'acht' },
	{ value: '9', german: 'neun' },
	{ value: '10', german: 'zehn' },
	{ value: '11', german: 'elf' },
	{ value: '12', german: 'zwölf' },
	{ value: '13', german: 'dreizehn' },
	{ value: '14', german: 'vierzehn' },
	{ value: '15', german: 'fünfzehn' },
	{ value: '16', german: 'sechzehn', note: 'sechs loses its -s' },
	{ value: '17', german: 'siebzehn', note: 'sieben loses its -en' },
	{ value: '18', german: 'achtzehn' },
	{ value: '19', german: 'neunzehn' },
	{ value: '20', german: 'zwanzig' }
];

export const tens: NumberWord[] = [
	{ value: '10', german: 'zehn' },
	{ value: '20', german: 'zwanzig' },
	{ value: '30', german: 'dreißig', note: 'with ß, not -zig' },
	{ value: '40', german: 'vierzig' },
	{ value: '50', german: 'fünfzig' },
	{ value: '60', german: 'sechzig', note: 'sechs loses its -s' },
	{ value: '70', german: 'siebzig', note: 'sieben loses its -en' },
	{ value: '80', german: 'achtzig' },
	{ value: '90', german: 'neunzig' }
];

export const largeNumbers: NumberWord[] = [
	{ value: '100', german: 'hundert', note: 'or einhundert' },
	{ value: '200', german: 'zweihundert' },
	{ value: '1 000', german: 'tausend', note: 'or eintausend' },
	{ value: '10 000', german: 'zehntausend' },
	{ value: '100 000', german: 'hunderttausend' },
	{ value: '1 000 000', german: 'eine Million', note: 'a noun: capitalised, written apart' },
	{ value: '2 000 000', german: 'zwei Millionen' },
	{ value: '1 000 000 000', german: 'eine Milliarde', note: 'an English billion' }
];

export const compounds: NumberWord[] = [
	{ value: '21', german: 'einundzwanzig', note: 'ones before tens, joined by und' },
	{ value: '22', german: 'zweiundzwanzig' },
	{ value: '35', german: 'fünfunddreißig' },
	{ value: '99', german: 'neunundneunzig' },
	{ value: '101', german: 'hunderteins', note: 'eins at the end of a number' },
	{ value: '121', german: 'hunderteinundzwanzig' },
	{ value: '1 999', german: 'eintausendneunhundertneunundneunzig' },
	{
		value: '1999 (year)',
		german: 'neunzehnhundertneunundneunzig',
		note: 'years before 2000 in hundreds'
	},
	{ value: '2026 (year)', german: 'zweitausendsechsundzwanzig' }
];

export const ordinals: NumberWord[] = [
	{ value: '1.', german: 'erste', note: 'irregular' },
	{ value: '2.', german: 'zweite' },
	{ value: '3.', german: 'dritte', note: 'irregular' },
	{ value: '4.', german: 'vierte' },
	{ value: '5.', german: 'fünfte' },
	{ value: '6.', german: 'sechste' },
	{ value: '7.', german: 'siebte', note: 'irregular' },
	{ value: '8.', german: 'achte', note: 'one t' },
	{ value: '9.', german: 'neunte' },
	{ value: '10.', german: 'zehnte' },
	{ value: '19.', german: 'neunzehnte', note: '-te up to 19' },
	{ value: '20.', german: 'zwanzigste', note: '-ste from 20' },
	{ value: '21.', german: 'einundzwanzigste' },
	{ value: '100.', german: 'hundertste' },
	{ value: '1000.', german: 'tausendste' }
];

export const numberNotes: string[] = [
	'eins is the number on its own and at the end of a longer number (hunderteins). Before a noun it declines like the article: ein Euro, eine Stunde. Inside a compound it is ein-: einundzwanzig.',
	'Clock times: um eins, but um ein Uhr.',
	'zwo is used in speech, on the phone and in the army, so zwei is not misheard as drei.',
	'Numbers below a million are written as one word: dreitausendvierhundertfünfundsechzig.',
	'Ordinals take adjective endings: der erste Tag, am dritten Mai, mein zweites Auto. Written as a numeral with a full stop: der 3. Mai.',
	'German writes a decimal comma and groups thousands with a space or full stop: 3,5 and 10.000.'
];

// ---------------------------------------------------------------------------

export const REFERENCE_PAGES = [
	{ slug: 'pronouns', title: 'Pronouns', blurb: 'Personal, possessive, reflexive and relative.' },
	{ slug: 'articles', title: 'Articles', blurb: 'der/die/das, ein and kein by case.' },
	{ slug: 'adjective-endings', title: 'Adjective endings', blurb: 'Strong, weak and mixed.' },
	{ slug: 'numbers', title: 'Numbers', blurb: 'Counting, compounds and ordinals.' }
] as const;
export type ReferenceSlug = (typeof REFERENCE_PAGES)[number]['slug'];

/** A row of a rendered table: a heading cell, then the cells, each with an optional example. */
export interface TableRow {
	head: string;
	cells: (string | null)[];
	/** A smaller line under each cell, e.g. "guter Wein" under "-er". */
	sub?: (string | null)[];
}

export const GRID_COLUMNS = GENDERS.map((g) => GENDER_LABEL[g]);

export function gridRows(grid: CaseGenderGrid, sub?: CaseGenderGrid): TableRow[] {
	return CASES.map((c) => ({
		head: CASE_LABEL[c],
		cells: GENDERS.map((g) => grid[c][g]),
		sub: sub && GENDERS.map((g) => sub[c][g])
	}));
}
