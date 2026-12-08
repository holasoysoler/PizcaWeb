/* ============================================================================
   This oracle owns the two interactions in assets/js/page-core.js: which
   language the page shows, and which project row (if any) is expanded. It
   maintains the promise that the toggle picks a language and the accordion
   keeps at most one row open, checked on the values these decisions return.

   preferredLang("es", "en", "en-US") // → "es"     — the URL lang forces it
   preferredLang("", "es", "en-US")   // → "es"     — the stored choice is next
   preferredLang("", null, "es-ES")   // → "es"     — the browser locale is last
   toggleLang("es")                   // → "en"     — the switch flips en↔es
   nextOpen("a", "b")                 // → "b"      — opening another closes the first
   nextOpen("a", "a")                 // → null     — clicking the open row closes it

   The hook is the accordion's single-open rule: a reader expects every row to
   toggle independently, but the SPEC says "Exactly one note may be open.
   Opening another closes the previous." Clicking the open row is the case that
   is easy to get wrong — it must close, not re-open.

   The mechanism is precedence and a one-element set. The language has three
   sources in a fixed order: the URL, the persisted choice, the browser locale.
   The accordion keeps a set of open ids that never holds more than one element;
   a click toggles membership, and a force close (Escape) empties it.

   The laws, each "for every …":
   - preferredLang returns the URL lang when valid, else the stored lang when
     valid, else the browser locale ("es" when it starts with "es", else "en").
   - toggleLang swaps en and es and is its own inverse.
   - nextOpen keeps at most one row open: the open row closes on click, another
     opens in its place, and a force close always closes.

   The model states the documented rule, not the code: the language model lists
   the three sources and their order; the accordion model steps a one-element
   set. It never reads production's implementation.

   Limits: langParam is expected already lowercased (page.js lowercases the URL
   param). The locale match is by "es" prefix, so "es", "es-ES" and "es-MX"
   all count as Spanish. Anything else is English.
   ========================================================================== */

import fc from 'fast-check'
import { oracleProperty, pass, differs } from '@tanstack/oracles'
import { preferredLang, toggleLang, nextOpen } from '../assets/js/page-core.js'

const obs = (o: { checkpoint: string; value: unknown }[], cp: string) =>
  o.find((x) => x.checkpoint === cp)!.value

/* Independent reference: the documented precedence, stated as three sources. */
const valid = (v: string | null) => v === 'en' || v === 'es'

function refPreferredLang(
  langParam: string | null,
  stored: string | null,
  navLang: string | null,
): string {
  if (valid(langParam)) return langParam
  if (valid(stored)) return stored
  return ((navLang || 'en').toLowerCase().startsWith('es')) ? 'es' : 'en'
}

/* Independent reference: the accordion is a one-element set. */
function refNext(
  openId: string | null,
  clickedId: string,
  forceClose: boolean,
): string | null {
  const open = new Set(openId ? [openId] : [])
  if (forceClose) return null
  if (open.has(clickedId)) open.delete(clickedId)
  else { open.clear(); open.add(clickedId) }
  return open.size ? [...open][0] : null
}

oracleProperty({
  id: 'site-preferred-lang',
  law: {
    statement:
      'preferredLang returns the URL lang when valid, else the stored lang when valid, ' +
      'else the browser locale ("es" when it starts with "es", "en" otherwise).',
    authority:
      'README: "?lang=en / ?lang=es forces a language; the choice persists in localStorage (pizca.lang)."',
    limits: 'langParam arrives already lowercased (page.js lowercases the URL param).',
  },
  histories: {
    arbitrary: fc.record({
      langParam: fc.oneof(fc.constant(''), fc.constant('en'), fc.constant('es'), fc.constant('fr'), fc.constant('de')),
      stored: fc.oneof(fc.constant(null), fc.constant('en'), fc.constant('es'), fc.constant('fr')),
      navLang: fc.oneof(fc.constant('es'), fc.constant('en'), fc.constant('es-ES'), fc.constant('en-US'), fc.constant('fr-FR'), fc.constant('ca-ES'), fc.constant(null)),
    }),
    runs: 300,
    fixedSeeds: [1, 2, 3],
  },
  model: (h: { langParam: string | null; stored: string | null; navLang: string | null }) =>
    refPreferredLang(h.langParam, h.stored, h.navLang),
  driver: (
    h: { langParam: string | null; stored: string | null; navLang: string | null },
    observe: (cp: string, val: unknown) => void,
  ) => {
    observe('lang', preferredLang(h.langParam, h.stored, h.navLang))
  },
  check: (_h, observations, expected) => {
    const actual = obs(observations, 'lang')
    return differs('lang', 'site-preferred-lang', actual, expected) ?? pass
  },
  owns: ['assets/js/page-core.js#preferredLang'],
})

oracleProperty({
  id: 'site-toggle-lang',
  law: {
    statement: 'toggleLang swaps en and es, and is its own inverse: toggleLang(toggleLang(l)) === l.',
    authority: 'SPEC: the language switch toggles between the two languages.',
    limits: 'Only en/es are meaningful inputs.',
  },
  histories: {
    arbitrary: fc.constantFrom('en', 'es'),
    runs: 100,
    fixedSeeds: [1, 2, 3],
  },
  model: (lang: string) => (lang === 'en' ? 'es' : 'en'),
  driver: (lang: string, observe: (cp: string, val: unknown) => void) => {
    observe('next', toggleLang(lang))
    observe('back', toggleLang(toggleLang(lang)))
  },
  check: (lang, observations, expected) => {
    const next = obs(observations, 'next')
    const back = obs(observations, 'back')
    return differs('next', 'site-toggle-lang', next, expected)
      ?? differs('back', 'site-toggle-lang', back, lang)
      ?? pass
  },
  owns: ['assets/js/page-core.js#toggleLang'],
})

oracleProperty({
  id: 'site-accordion-single-open',
  law: {
    statement:
      'nextOpen keeps at most one row open: clicking the open row closes it, clicking another ' +
      'opens exactly that one (closing the previous), and forceClose always closes.',
    authority: 'SPEC: "Exactly one note may be open. Opening another closes the previous."',
    limits: 'None.',
  },
  histories: {
    arbitrary: fc.record({
      openId: fc.oneof(fc.constant(null), fc.constantFrom('a', 'b', 'c')),
      clickedId: fc.constantFrom('a', 'b', 'c'),
      forceClose: fc.boolean(),
    }),
    runs: 300,
    fixedSeeds: [1, 2, 3],
  },
  model: (h: { openId: string | null; clickedId: string; forceClose: boolean }) =>
    refNext(h.openId, h.clickedId, h.forceClose),
  driver: (
    h: { openId: string | null; clickedId: string; forceClose: boolean },
    observe: (cp: string, val: unknown) => void,
  ) => {
    observe('next', nextOpen(h.openId, h.clickedId, h.forceClose))
  },
  check: (_h, observations, expected) => {
    const actual = obs(observations, 'next')
    return differs('next', 'site-accordion-single-open', actual, expected) ?? pass
  },
  owns: ['assets/js/page-core.js#nextOpen'],
})
