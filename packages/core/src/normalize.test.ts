import { describe, expect, it } from 'vitest';
import { validateValue, type DialogDocument } from './index.js';

function normalized(value: unknown): DialogDocument {
  const result = validateValue(value);
  if (!result.ok) throw new Error(JSON.stringify(result.diagnostics));
  return result.document;
}

const DOCUMENT = {
  opendialog: '0.1-draft',
  info: { title: 'Riverwood' },
  'x-b': 2,
  'x-a': { z: 1 },
  speakers: { zed: { name: 'Zed' }, al: { name: 'Al', title: 'Guide', character: 'x-arcanus-npc:al' } },
  dialogs: {
    zeta: { start: 'a', nodes: { a: {} } },
    alpha: {
      speaker: 'speaker:al',
      everyday: true,
      priority: 2,
      start: 'm',
      nodes: {
        m: {
          effects: [
            { setFlag: { id: 'met' } },
            { take: { ref: 'item:coin', count: 3 } },
            { signal: { type: 'shake', params: { b: 1, a: 2 } } },
          ],
          lines: [{ text: 'One.' }, { id: 'two', speaker: 'zed', text: 'Two.', emotion: 'happy', when: { flag: { id: 'f', scope: 'player' } } }],
          choices: [{ text: 'Go.', next: 'b' }, { id: 'stay', text: 'Stay.', effects: [{ open: 'shop' }] }],
          next: 'b',
        },
        b: { branch: { select: 'random', cases: [{ when: { hour: { from: 22, to: 4 } }, next: 'm' }, { next: 'm' }], otherwise: 'm' } },
      },
    },
  },
};

describe('normalize', () => {
  const document = normalized(DOCUMENT);
  const alpha = document.dialogs[0];

  it('sorts keyed maps by id and keeps array order', () => {
    expect(document.speakers.map((s) => s.id)).toEqual(['al', 'zed']);
    expect(document.dialogs.map((d) => d.id)).toEqual(['alpha', 'zeta']);
    expect(alpha?.nodes.map((n) => n.id)).toEqual(['b', 'm']);
    expect(alpha?.nodes[1]?.lines.map((l) => l.text)).toEqual(['One.', 'Two.']);
  });

  it('applies the defaults the specification states', () => {
    expect(document.info.language).toBe('en');
    expect(document.dialogs[1]).toMatchObject({ everyday: false, priority: 0 });
    expect(document.dialogs[1]?.speaker).toBeUndefined();
    expect(alpha?.nodes[1]?.effects[0]).toEqual({ kind: 'setFlag', id: 'met', scope: 'world', value: true });
  });

  it('resolves each line speaker and strips qualifiers', () => {
    expect(alpha?.speaker).toBe('al');
    expect(alpha?.nodes[1]?.lines.map((l) => l.speaker)).toEqual(['al', 'zed']);
  });

  it('gives every line and choice a localization key (ADR-0005)', () => {
    const node = alpha?.nodes[1];
    expect(node?.lines.map((l) => l.key)).toEqual(['alpha/m/0', 'alpha/two']);
    expect(node?.exit.kind === 'choices' ? node.exit.choices.map((c) => c.key) : []).toEqual(['alpha/m/c0', 'alpha/stay']);
  });

  it('turns exits into one tagged shape', () => {
    expect(alpha?.nodes[1]?.exit).toMatchObject({ kind: 'choices', fallback: 'b' });
    expect(alpha?.nodes[0]?.exit).toEqual({
      kind: 'branch',
      select: 'random',
      cases: [{ when: { kind: 'hour', from: 22, to: 4 }, next: 'm' }, { next: 'm' }],
      otherwise: 'm',
    });
    expect(document.dialogs[1]?.nodes[0]?.exit).toEqual({ kind: 'end' });
  });

  it('reads references into their ADR-0004 forms', () => {
    const effects = alpha?.nodes[1]?.effects;
    expect(effects?.[1]).toEqual({ kind: 'take', ref: { raw: 'item:coin', form: 'foreign', kind: 'item', id: 'coin' }, count: 3 });
    const exit = alpha?.nodes[1]?.exit;
    expect(exit?.kind === 'choices' ? exit.choices[1]?.effects[0] : undefined).toEqual({
      kind: 'open',
      ref: { raw: 'shop', form: 'opaque', kind: null, id: 'shop' },
    });
    expect(document.speakers[0]?.character).toEqual({ raw: 'x-arcanus-npc:al', form: 'vendor', kind: 'x-arcanus-npc', id: 'al' });
  });

  it('carries extensions sorted and signal params untouched', () => {
    expect(Object.keys(document.extensions)).toEqual(['x-a', 'x-b']);
    expect(alpha?.nodes[1]?.effects[2]).toEqual({ kind: 'signal', type: 'shake', params: { b: 1, a: 2 } });
  });

  it('rebuilds composite conditions in order', () => {
    const doc = normalized({
      ...DOCUMENT,
      dialogs: {
        d: {
          speaker: 'al',
          start: 'a',
          nodes: { a: { lines: [{ text: 'x', when: { all: [{ hour: { from: 1, to: 2 } }, { any: [{ not: { flag: { id: 'a' } } }, { has: { ref: 'item:k' } }] }] } }] } },
        },
      },
    });
    expect(doc.dialogs[0]?.nodes[0]?.lines[0]?.when).toEqual({
      kind: 'all',
      conditions: [
        { kind: 'hour', from: 1, to: 2 },
        {
          kind: 'any',
          conditions: [
            { kind: 'not', condition: { kind: 'flag', id: 'a', scope: 'world' } },
            { kind: 'has', ref: { raw: 'item:k', form: 'foreign', kind: 'item', id: 'k' }, count: 1 },
          ],
        },
      ],
    });
  });
});
