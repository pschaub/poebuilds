import type { Pair } from '../i18n';

/** Meldung für die Oberfläche, in beiden Sprachen. */
export class MergeError extends Error {
  constructor(readonly text: Pair) {
    super(text[1]);
  }
}
const fail = (de: string, en: string): never => {
  throw new MergeError([de, en]);
};

const firstOf = (text: string, ...patterns: RegExp[]) => patterns.map((p) => text.search(p)).find((at) => at >= 0) ?? -1;

/**
 * Setzt die Markierungen eines Buildfilters in einen eigenen FilterBlade-Export ein.
 * Die Zielwaffen kommen vor die Regeln für besondere Gegenstände, der Rest dahinter.
 */
export function mergeFilters(own: string, build: string): { text: string; first: boolean } {
  const text = own.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  if (/BUILDPFADE-BEGIN|\$type->buildpfade\b|^# Buildpfade \//im.test(text)) {
    fail('Diese Datei enthält schon Markierungen von Buildpfade. Wähle den ursprünglichen FilterBlade-Export.', 'This file already contains markers from this site. Select the original FilterBlade export.');
  }
  const rules = text.replace(/#.*$/gm, '');
  const complete = [/^[ \t]*Show\b/im, /^[ \t]*Hide\b/im, /WaystoneTier|"Waystones"/i, /"Talismans"/i].every((p) => p.test(rules));
  if (/[\x00-\x08\x0B\x0C\x0E-\x1F\uFFFD]/.test(text) || !complete) {
    fail('Bitte eine vollständige PoE-2-Datei von FilterBlade oder NeverSink wählen.', 'Please select a complete PoE 2 file from FilterBlade or NeverSink.');
  }
  // Auch ältere Standardfilter enthalten Sanguar. Mindestens eine der
  // neueren Basen muss in einer aktiven BaseType-Zeile vorkommen.
  const standard = /^[ \t]*#[ \t]*(?:NeverSink's Indepth Loot Filter - for Path of Exile 2|AUTHOR:[ \t]*NeverSink)[ \t]*$/im.test(text);
  const recent = /^[ \t]*BaseType\b[^\n]*"(?:Bat Idol|Bloodbound Essence|Essence of the Sanguar|Enriched Bloodstone Amulet|Enriched Crimson Amulet|Studded Boots)"/im.test(rules);
  const obsolete = /"(?:Crimson Copper|Crimson Leather|Crimson Silver)"/i.test(rules);
  const sanguar = /"(?:Sanguar Resin|Sanguar Thread|Sanguar Oil)"/i.test(rules);
  if (obsolete || !sanguar || (standard && !recent)) {
    fail('Bitte zuerst die aktuelle PoE-2-Fassung von FilterBlade exportieren.', 'Please export the current PoE 2 version from FilterBlade first.');
  }
  if (/^\s*Import\b/im.test(rules)) {
    fail('Diese Datei benötigt weitere Dateien. Bitte einen einzelnen vollständigen Filter wählen.', 'This file imports other files. Please select one complete filter.');
  }

  const marks = build.match(/^# BUILDPFADE-BEGIN [^\n]+\n[\s\S]+?^# BUILDPFADE-END$/m)?.[0];
  const targets = build.match(/^# BUILDPFADE-PRE [^\n]+\n[\s\S]+?^# BUILDPFADE-PRE-END$/m)?.[0];
  if (!marks || !targets || [marks, targets].some((block) => /^[ \t]*(?:Hide|Minimal|Import)\b/im.test(block))) {
    return fail('Markierungen konnten nicht geladen werden. Bitte erneut versuchen.', 'Could not load the markers. Please try again.');
  }

  // Manche Exporte enthalten die Wegpunkt-Kommentare nicht. Dann helfen die Regelnamen.
  const at = firstOf(text,
    /^#\s*!! Waypoint c3\.flasks\.endgame\s*:/im,
    /^(?:Show|Hide)\b[^\n]*\$type->endgame->flasks\b/im,
    // Bei Uber Plus Strict sind die Fläschchenregeln auskommentiert.
    /^(?:Show|Hide)\b[^\n]*\$type->endgame->charms\b/im,
    /^(?:Show|Hide)\b/im,
  );
  let before = firstOf(text, /^#\s*!! Waypoint c3\.exotic\.state\.hightier\s*:/im, /^(?:Show|Hide)\b[^\n]*\$type->ut->rare\b/im);
  if (before < 0 || before > at) before = at;

  return {
    text: `${text.slice(0, before)}\n${targets}\n\n${text.slice(before, at)}\n${marks}\n\n${text.slice(at)}`,
    first: !/^Show\b/im.test(text.slice(0, at)),
  };
}
