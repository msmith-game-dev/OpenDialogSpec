/**
 * Semantic rules beyond what the corpus exercises: catalogues of several
 * documents (SEM-8, cross-document speakers and references), open and closed
 * runs, and rule details the corpus cases cannot pin down one by one.
 */

import { describe, expect, it } from 'vitest';
import { validateCatalogue, validateValue } from './index.js';

const doc = (extra: Record<string, unknown>): Record<string, unknown> => ({
  opendialog: '0.1-draft',
  info: { title: 't' },
  dialogs: { d: { start: 'a', nodes: { a: {} } } },
  ...extra,
});

const source = (value: unknown, file: string): { text: string; file: string } => ({ text: JSON.stringify(value), file });

const lineWhen = (when: unknown): Record<string, unknown> =>
  doc({
    speakers: { s: { name: 'S' } },
    dialogs: { d: { speaker: 's', start: 'a', nodes: { a: { lines: [{ text: 'x', when }] } } } },
  });

describe('a catalogue of several documents', () => {
  it('resolves a speaker defined in another document (SEM-2)', () => {
    const cast = doc({ speakers: { hesk: { name: 'Hesk' } }, dialogs: { cast: { start: 'a', nodes: { a: {} } } } });
    const lines = doc({ dialogs: { talk: { speaker: 'hesk', start: 'a', nodes: { a: { lines: [{ text: 'Hi.' }] } } } } });

    expect(validateCatalogue([source(cast, 'cast.json'), source(lines, 'lines.json')]).ok).toBe(true);
    expect(validateCatalogue([source(lines, 'lines.json')]).ok).toBe(false);
  });

  it('rejects an id defined by two documents, in the second (SEM-8)', () => {
    const one = doc({ speakers: { hesk: { name: 'Hesk' } } });
    const two = doc({ speakers: { hesk: { name: 'Other Hesk' } }, dialogs: { e: { start: 'a', nodes: { a: {} } } } });
    const result = validateCatalogue([source(one, 'one.json'), source(two, 'two.json')]);

    expect(result.ok).toBe(false);
    expect(result.documents[0]?.diagnostics).toEqual([]);
    expect(result.documents[1]?.diagnostics.map((d) => d.code)).toEqual(['ODS0015']);
    expect(result.documents[1]?.diagnostics[0]?.pointer).toBe('/speakers/hesk');
  });

  it('rejects a dialog id defined twice', () => {
    const result = validateCatalogue([source(doc({}), 'a.json'), source(doc({}), 'b.json')]);
    expect(result.documents[1]?.diagnostics.map((d) => d.code)).toEqual(['ODS0015']);
  });

  it('resolves a dialog-node reference into another document (SEM-7)', () => {
    const target = doc({ dialogs: { intro: { start: 'hello', nodes: { hello: {} } } } });
    const user = lineWhen({ state: { ref: 'dialog-node:intro/hello', is: 'seen' } });
    expect(validateCatalogue([source(target, 't.json'), source(user, 'u.json')]).ok).toBe(true);
    expect(validateCatalogue([source(user, 'u.json')]).ok).toBe(false);
  });

  it('returns no documents when any member is invalid, because references span them', () => {
    const result = validateCatalogue([source(doc({}), 'a.json'), { text: '{', file: 'b.json' }]);
    expect(result.ok).toBe(false);
    expect(result.documents.map((d) => d.document)).toEqual([null, null]);
  });
});

describe('open and closed runs (OpenGameSpec ADR-0004 §5)', () => {
  const foreign = doc({
    speakers: { s: { name: 'S', character: 'npc:hesk' } },
    dialogs: {
      d: {
        speaker: 's',
        start: 'a',
        nodes: {
          a: {
            effects: [{ start: 'quest:wellspring' }, { give: { ref: 'item:sluice-key' } }, { open: 'x-arcanus-service:well' }],
            lines: [{ text: 'x', when: { all: [{ has: { ref: 'item:key' } }, { state: { ref: 'Library.Key', is: 'open' } }] } }],
          },
        },
      },
    },
  });

  it('counts foreign family references as unchecked and passes an open run', () => {
    const result = validateValue(foreign);
    expect(result.ok).toBe(true);
    expect(result.unchecked.map((u) => [u.reference, u.kind, u.pointer])).toEqual([
      ['npc:hesk', 'npc', '/speakers/s/character'],
      ['quest:wellspring', 'quest', '/dialogs/d/nodes/a/effects/0/start'],
      ['item:sluice-key', 'item', '/dialogs/d/nodes/a/effects/1/give/ref'],
      ['item:key', 'item', '/dialogs/d/nodes/a/lines/0/when/all/0/has/ref'],
    ]);
  });

  it('makes each unchecked reference an error in a closed run', () => {
    const result = validateValue(foreign, { closed: true });
    expect(result.ok).toBe(false);
    expect(result.diagnostics.map((d) => d.code)).toEqual(['ODS0016', 'ODS0016', 'ODS0016', 'ODS0016']);
  });

  it('never resolves vendor kinds or unqualified strings, open or closed', () => {
    const result = validateValue(lineWhen({ has: { ref: 'x-arcanus-rune:anything at all' } }), { closed: true });
    expect(result.ok).toBe(true);
    expect(result.unchecked).toEqual([]);
  });
});

describe('rule details', () => {
  it('accepts a redundant speaker qualifier in a typed slot and strips it', () => {
    const result = validateValue(
      doc({ speakers: { s: { name: 'S' } }, dialogs: { d: { speaker: 'speaker:s', start: 'a', nodes: { a: { lines: [{ text: 'x' }] } } } } }),
    );
    expect(result.ok).toBe(true);
    expect(result.document?.dialogs[0]?.speaker).toBe('s');
  });

  it('checks hour windows nested inside all/any/not (SEM-4)', () => {
    const result = validateValue(lineWhen({ any: [{ flag: { id: 'a' } }, { not: { hour: { from: 3, to: 3 } } }] }));
    expect(result.diagnostics.map((d) => [d.code, d.pointer])).toEqual([
      ['ODS0011', '/dialogs/d/nodes/a/lines/0/when/any/1/not/hour'],
    ]);
  });

  it('accepts the whole day and windows that wrap', () => {
    expect(validateValue(lineWhen({ hour: { from: 0, to: 24 } })).ok).toBe(true);
    expect(validateValue(lineWhen({ hour: { from: 22, to: 4 } })).ok).toBe(true);
  });

  it('does not treat a cycle through a node that waits as automatic (SEM-6)', () => {
    const result = validateValue(
      doc({
        speakers: { s: { name: 'S' } },
        dialogs: { d: { speaker: 's', start: 'a', nodes: { a: { next: 'b' }, b: { lines: [{ text: 'x' }], next: 'a' } } } },
      }),
    );
    expect(result.ok).toBe(true);
  });

  it('treats a choice node as waiting, even when its fallback loops (SEM-6)', () => {
    const result = validateValue(doc({ dialogs: { d: { start: 'a', nodes: { a: { choices: [{ text: 'x' }], next: 'a' } } } } }));
    expect(result.ok).toBe(true);
  });

  it('follows branch otherwise when looking for automatic cycles', () => {
    const result = validateValue(
      doc({ dialogs: { d: { start: 'a', nodes: { a: { branch: { select: 'random', cases: [{ when: { flag: { id: 'f' } }, next: 'b' }], otherwise: 'a' } }, b: {} } } } }),
    );
    expect(result.diagnostics.map((d) => d.code)).toEqual(['ODS0013']);
  });

  it('reports every dangling node reference, not only the first (SEM-1)', () => {
    const result = validateValue(
      doc({ dialogs: { d: { start: 'x', nodes: { a: { branch: { select: 'first', cases: [{ next: 'y' }], otherwise: 'z' } } } } } }),
    );
    expect(result.diagnostics.map((d) => d.pointer)).toEqual([
      '/dialogs/d/start',
      '/dialogs/d/nodes/a/branch/cases/0/next',
      '/dialogs/d/nodes/a/branch/otherwise',
    ]);
  });

  it('does not resolve a node named after an Object.prototype member', () => {
    const result = validateValue(doc({ dialogs: { d: { start: 'a', nodes: { a: { next: 'constructor' } } } } }));
    expect(result.diagnostics.map((d) => d.code)).toEqual(['ODS0008']);
  });

  it('rejects a dialog-node reference without a node segment (SEM-7)', () => {
    const result = validateValue(lineWhen({ state: { ref: 'dialog-node:d', is: 'seen' } }));
    expect(result.diagnostics.map((d) => d.code)).toEqual(['ODS0014']);
  });
});
