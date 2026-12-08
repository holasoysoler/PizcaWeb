/* ============================================================================
   This oracle owns the bilingual content in assets/js/site-content.js: the
   `en` and `es` objects that page.js renders. It maintains the promise that
   the two languages stay the same shape, checked on the structure of `SITE`.

   SITE.en.projects[i].id   // → the same id in SITE.es.projects[i]
   SITE.en.projects[i].tone // → the same tone (the styling field)
   SITE.en.footerLinks[i].href // → the same href
   SITE.en.meta.length      // → SITE.es.meta.length

   The hook is the edit workflow the README warns about: content lives in one
   file under `en` and `es`, edited by hand, "same shape; edit both". A
   translator changes one project's `status` and forgets the other side, or
   drops a `facts` entry in one language only. The page renders by id and tone,
   so a mismatched id or tone breaks the expand/collapse or the status colour,
   and a missing fact row just disappears.

   The mechanism is parity: the two sides share every structural field, but the
   translated values (status, summary, note, fact text) are allowed to differ.
   The identity fields that drive rendering — project `id`, `tone`, footer
   `href`, discipline `n` — must match exactly, and every array must keep the
   same length.

   The laws, each "for every …":
   - en and es have the same shape: the same top-level keys, the same array
     lengths, and the same id/tone/href/n identity fields, with parallel key
     shapes throughout.
   - en.lang is "en", es.lang is "es", and the language buttons point at each
     other ("ES" / "EN").

   The model states the rule a reader relies on, never the code's values: it
   extracts structure and identity, and deliberately ignores the translated
   text, so a content edit in one language is not mistaken for a shape bug.

   Limits: the oracle checks parity, not translation quality — a wrong or
   missing translation with the right shape passes. The exact field names are
   the page's own contract (page.js reads `pair.k`/`pair.v`, `project.facts`).
   ========================================================================== */

import { oracleProperty, pass, differs } from '@tanstack/oracles'
import { SITE } from '../assets/js/site-content.js'

const obs = (o: { checkpoint: string; value: unknown }[], cp: string) =>
  o.find((x) => x.checkpoint === cp)!.value

/* The structural fingerprint: keys, lengths, and identity fields, and nothing
   that is translated. Two languages have the same shape exactly when their
   fingerprints are deep-equal. */
type Project = { id: unknown; tone: unknown; facts: object[] }
type Discipline = { n: unknown }
type Link = { href: unknown }
interface Lang {
  tail: unknown[]
  meta: object[]
  projects: Project[]
  disciplines: Discipline[]
  footerLinks: Link[]
  [key: string]: unknown
}

const keys = (o: object): string[] => Object.keys(o).sort()

function shapeOf(s: Lang) {
  return {
    keys: keys(s),
    tailLen: s.tail.length,
    metaLen: s.meta.length,
    metaKeys: s.meta.map(keys),
    projects: s.projects.map((p) => ({
      id: p.id,
      tone: p.tone,
      keys: keys(p),
      factsLen: p.facts.length,
      factKeys: p.facts.map(keys),
    })),
    disciplines: s.disciplines.map((d) => ({ n: d.n, keys: keys(d) })),
    footerLinks: s.footerLinks.map((l) => ({ href: l.href, keys: keys(l) })),
  }
}

oracleProperty({
  id: 'site-shape-parity',
  law: {
    statement:
      'en and es have the same shape: the same top-level keys and array lengths, ' +
      'and the same project id/tone, footer href and discipline n identity fields, ' +
      'with parallel key shapes throughout.',
    authority: 'README: "Both languages live in site.js under en and es. Same shape; edit both."',
    limits:
      'Parity only, not translation quality: a wrong translated value with the right ' +
      'shape passes. Translated values (status, summary, note, fact text) may differ.',
  },
  histories: [{}],
  model: () => null,
  driver: (_h, observe: (cp: string, val: unknown) => void) => {
    observe('enShape', shapeOf(SITE.en))
    observe('esShape', shapeOf(SITE.es))
  },
  check: (_h, observations) => {
    const enShape = obs(observations, 'enShape')
    const esShape = obs(observations, 'esShape')
    return differs('enShape', 'site-shape-parity', enShape, esShape) ?? pass
  },
  owns: ['assets/js/site-content.js'],
})

oracleProperty({
  id: 'site-lang-consistency',
  law: {
    statement:
      'en.lang is "en", es.lang is "es", en.langButton is "ES", and es.langButton is "EN".',
    authority: 'SPEC: the language toggle switches between en and es and back.',
    limits: 'None.',
  },
  histories: [{}],
  model: () => null,
  driver: (_h, observe: (cp: string, val: unknown) => void) => {
    observe('lang', {
      en: SITE.en.lang,
      es: SITE.es.lang,
      enBtn: SITE.en.langButton,
      esBtn: SITE.es.langButton,
    })
  },
  check: (_h, observations) => {
    const v = obs(observations, 'lang')
    const expected = { en: 'en', es: 'es', enBtn: 'ES', esBtn: 'EN' }
    return differs('lang', 'site-lang-consistency', v, expected) ?? pass
  },
  owns: ['assets/js/site-content.js'],
})
