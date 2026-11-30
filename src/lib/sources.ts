/**
 * Where data comes from: the datasets credited on the attribution page, and the source
 * marker shown on each example sentence.
 *
 * Keep DATASETS in step with data/README.md; a unit test checks that every link there
 * appears here.
 */

export interface Dataset {
	/** Anchor on the attribution page. */
	id: string;
	name: string;
	url: string;
	/** Who publishes it, and how the app gets it. */
	via?: { name: string; url: string }[];
	licence: { name: string; url: string };
	usedFor: string;
}

const CC_BY_SA_4 = {
	name: 'CC BY-SA 4.0',
	url: 'https://creativecommons.org/licenses/by-sa/4.0/'
};

export const DATASETS: Dataset[] = [
	{
		id: 'wiktionary',
		name: 'English Wiktionary',
		url: 'https://en.wiktionary.org',
		via: [
			{ name: 'wiktextract', url: 'https://github.com/tatuylonen/wiktextract' },
			{ name: 'kaikki.org', url: 'https://kaikki.org/dictionary/German/' }
		],
		licence: CC_BY_SA_4,
		usedFor:
			'Dictionary entries: meanings, grammar (gender, plurals, principal parts, cases), inflected forms and the dictionary example sentences, marked “Wiktionary”.'
	},
	{
		id: 'tatoeba',
		name: 'Tatoeba',
		url: 'https://tatoeba.org',
		licence: { name: 'CC BY 2.0 FR', url: 'https://creativecommons.org/licenses/by/2.0/fr/' },
		usedFor:
			'German–English sentence pairs used as example sentences, marked “Tatoeba”. Each links to the sentence on tatoeba.org, where its contributors are credited.'
	},
	{
		id: 'frequency',
		name: 'FrequencyWords',
		url: 'https://github.com/hermitdave/FrequencyWords',
		via: [{ name: 'OpenSubtitles 2018, German', url: 'https://www.opensubtitles.org' }],
		licence: CC_BY_SA_4,
		usedFor: 'Word frequencies: choosing the 10,000 most common German words for the word bank.'
	}
];

/** The word bank combines the datasets above, so it is shared under their licence. */
export const WORDBANK_LICENCE = CC_BY_SA_4;

export type ExampleSource = 'dictionary' | 'tatoeba' | 'ai' | 'manual';

export interface ExampleView {
	german: string;
	english: string | null;
	source: ExampleSource;
	tatoebaId: number | null;
}

export const SOURCE_MARKER: Record<
	ExampleSource,
	{ label: string; title: string; anchor: string }
> = {
	dictionary: { label: 'Wiktionary', title: 'From Wiktionary', anchor: 'wiktionary' },
	tatoeba: { label: 'Tatoeba', title: 'From Tatoeba', anchor: 'tatoeba' },
	ai: { label: 'AI', title: 'Drafted by AI', anchor: 'ai' },
	manual: { label: 'yours', title: 'Added by you', anchor: 'yours' }
};

/** The sentence's own page on tatoeba.org. */
export const tatoebaUrl = (id: number) => `https://tatoeba.org/en/sentences/show/${id}`;
