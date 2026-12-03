import { describe, expect, it } from 'vitest';
import {
	CASES,
	GENDERS,
	adjectiveDeclensions,
	cardinals,
	definiteArticle,
	indefiniteArticle,
	negativeArticle,
	ordinals,
	personalPronouns,
	possessiveExample,
	possessiveGrid,
	possessiveStems,
	reflexivePronouns,
	relativePronouns,
	type CaseGenderGrid
} from './tables.js';

const cells = (g: CaseGenderGrid) => CASES.flatMap((c) => GENDERS.map((x) => g[c][x]));

describe('reference tables', () => {
	it('fills every case × gender cell', () => {
		for (const g of [
			definiteArticle,
			negativeArticle,
			relativePronouns,
			possessiveExample,
			...adjectiveDeclensions.flatMap((d) => [d.endings, d.examples])
		])
			for (const cell of cells(g)) expect(cell).toMatch(/\S/);
	});

	it('leaves only the plural of ein empty', () => {
		for (const c of CASES) {
			expect(indefiniteArticle[c].plural).toBeNull();
			for (const g of GENDERS.slice(0, 3)) expect(indefiniteArticle[c][g]).toMatch(/^ein/);
		}
	});

	it('spells kein as ein with a k in the singular', () => {
		for (const c of CASES)
			for (const g of GENDERS.slice(0, 3))
				expect(negativeArticle[c][g]).toBe(`k${indefiniteArticle[c][g]}`);
	});

	it('has the relative pronouns that differ from the article', () => {
		expect(relativePronouns.genitive).toEqual({
			masculine: 'dessen',
			feminine: 'deren',
			neuter: 'dessen',
			plural: 'deren'
		});
		expect(relativePronouns.dative.plural).toBe('denen');
		for (const c of ['nominative', 'accusative'] as const)
			expect(relativePronouns[c]).toEqual(definiteArticle[c]);
	});

	it('declines possessives like kein', () => {
		expect(possessiveExample.dative.plural).toBe('meinen');
		expect(possessiveExample.nominative.masculine).toBe('mein');
		expect(possessiveGrid('euer', 'eur').accusative.masculine).toBe('euren');
		expect(possessiveGrid('euer', 'eur').nominative.neuter).toBe('euer');
		expect(possessiveStems).toHaveLength(personalPronouns.length);
	});

	it('gives every person all four cases and both reflexive cases', () => {
		for (const p of personalPronouns) for (const c of CASES) expect(p[c]).toMatch(/^\p{L}+$/u);
		for (const p of reflexivePronouns) {
			expect(p.accusative).toMatch(/^\p{L}+$/u);
			expect(p.dative).toMatch(/^\p{L}+$/u);
		}
	});

	it('uses each adjective ending in its example', () => {
		for (const d of adjectiveDeclensions)
			for (const c of CASES)
				for (const g of GENDERS) {
					const ending = d.endings[c][g]!.slice(1);
					expect(d.examples[c][g], `${d.id} ${c} ${g}`).toMatch(new RegExp(`(^| )gut${ending} `));
				}
	});

	it('uses the article each declension expects', () => {
		const [strong, weak, mixed] = adjectiveDeclensions;
		for (const c of CASES)
			for (const g of GENDERS) {
				expect(strong.examples[c][g]).toMatch(/^gut/);
				expect(weak.examples[c][g]!.split(' ')[0]).toBe(definiteArticle[c][g]);
				expect(mixed.examples[c][g]!.split(' ')[0]).toBe(
					indefiniteArticle[c][g] ?? negativeArticle[c][g]
				);
			}
	});

	it('counts 0 to 20 and has ordinals', () => {
		expect(cardinals.map((n) => Number(n.value))).toEqual([...Array(21).keys()]);
		expect(ordinals.find((n) => n.value === '20.')?.german).toBe('zwanzigste');
	});
});
