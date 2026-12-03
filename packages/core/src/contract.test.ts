/**
 * The guarantees core makes about ITSELF, independent of any one rule —
 * asserted across hostile input rather than chosen input.
 */

import { readFileSync, readdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { parseAndValidate, validateValue } from './index.js';
import { DIAGNOSTIC_CATALOGUE } from './diagnostic.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const CORPUS_DIR = resolve(HERE, '../../schema/corpus');

const invalidCorpusFiles = readdirSync(resolve(CORPUS_DIR, 'invalid'))
  .filter((name) => name.endsWith('.json'))
  .map((name) => `invalid/${name}`);

describe('every diagnostic is actionable', () => {
  it.each(invalidCorpusFiles)('%s — pointer present, loc present, layer honest', (file) => {
    const result = parseAndValidate(readFileSync(resolve(CORPUS_DIR, file), 'utf8'), { file });

    expect(result.diagnostics.length).toBeGreaterThan(0);

    for (const diagnostic of result.diagnostics) {
      expect(typeof diagnostic.pointer, `${file}: ${diagnostic.code}`).toBe('string');
      expect(diagnostic.loc, `${file}: ${diagnostic.code} has no loc`).toBeDefined();
      expect(diagnostic.loc?.line).toBeGreaterThan(0);
      expect(diagnostic.loc?.column).toBeGreaterThan(0);
      expect(diagnostic.loc?.file).toBe(file);
      expect(diagnostic.layer).toBe(DIAGNOSTIC_CATALOGUE[diagnostic.code].layer);
      expect(diagnostic.message.length).toBeGreaterThan(0);
      expect(diagnostic.message.endsWith('.'), 'messages carry no trailing period').toBe(false);
    }
  });
});

describe('core never throws for user input', () => {
  const hostile: [string, unknown][] = [
    ['null', null],
    ['undefined', undefined],
    ['a number', 7],
    ['NaN', Number.NaN],
    ['a string', 'opendialog'],
    ['an empty array', []],
    ['a function', () => undefined],
    ['a Map', new Map()],
    ['a prototype-shaped object', JSON.parse('{"__proto__":{"polluted":true}}')],
    ['dialogs as a string', { opendialog: '0.1-draft', info: { title: 't' }, dialogs: 'hello' }],
    ['nodes as an array', { opendialog: '0.1-draft', info: { title: 't' }, dialogs: { d: { start: 'a', nodes: [] } } }],
    ['a condition as an array', {
      opendialog: '0.1-draft', info: { title: 't' },
      dialogs: { d: { start: 'a', nodes: { a: { lines: [{ text: 'x', when: [] }] } } } },
    }],
    ['an empty condition', {
      opendialog: '0.1-draft', info: { title: 't' },
      dialogs: { d: { start: 'a', nodes: { a: { lines: [{ text: 'x', when: {} }] } } } },
    }],
    ['a start named constructor', {
      opendialog: '0.1-draft', info: { title: 't' }, dialogs: { d: { start: 'constructor', nodes: { a: {} } } },
    }],
  ];

  it.each(hostile)('returns diagnostics for %s', (_label, value) => {
    const result = validateValue(value);

    expect(result.ok).toBe(false);
    expect(result.diagnostics.length).toBeGreaterThan(0);
  });

  const hostileText: [string, string][] = [
    ['an empty string', ''],
    ['whitespace only', '   \n\t  '],
    ['a byte-order mark', '﻿{"opendialog":"0.1-draft"}'],
    ['unbalanced braces', '{{{{{{'],
    ['duplicate keys', '{"opendialog":"0.1-draft","opendialog":"9.9-draft"}'],
    ['a lone surrogate', '{"opendialog":"\\ud800"}'],
    ['deeply nested arrays', `${'['.repeat(20_000)}${']'.repeat(20_000)}`],
  ];

  it.each(hostileText)('returns diagnostics for %s', (_label, text) => {
    const result = parseAndValidate(text, { file: 'dialogs/hostile.json' });

    expect(result.ok).toBe(false);
    expect(result.diagnostics.length).toBeGreaterThan(0);
  });
});

describe('algorithms are bounded by heap, not call stack', () => {
  it('validates a chain of twenty thousand nodes', () => {
    const nodes: Record<string, unknown> = {};
    for (let i = 0; i < 20_000; i += 1) {
      nodes[`n-${i}`] = i === 19_999 ? {} : { next: `n-${i + 1}` };
    }
    const result = validateValue({
      opendialog: '0.1-draft',
      info: { title: 't' },
      dialogs: { long: { start: 'n-0', nodes } },
    });

    expect(result.ok).toBe(true);
    expect(result.document?.dialogs[0]?.nodes).toHaveLength(20_000);
  });

  it('reports a cycle closing a chain of twenty thousand nodes', () => {
    const nodes: Record<string, unknown> = {};
    for (let i = 0; i < 20_000; i += 1) nodes[`n-${i}`] = { next: `n-${(i + 1) % 20_000}` };
    const result = validateValue({ opendialog: '0.1-draft', info: { title: 't' }, dialogs: { long: { start: 'n-0', nodes } } });

    expect(result.ok).toBe(false);
    expect(result.diagnostics.map((d) => d.code)).toEqual(['ODS0013']);
  });

  it('normalizes a condition nested five hundred levels deep', () => {
    let when: unknown = { flag: { id: 'deep' } };
    for (let i = 0; i < 500; i += 1) when = { not: when };
    const result = validateValue({
      opendialog: '0.1-draft',
      info: { title: 't' },
      speakers: { s: { name: 'S' } },
      dialogs: { d: { speaker: 's', start: 'a', nodes: { a: { lines: [{ text: 'x', when }] } } } },
    });

    expect(result.ok).toBe(true);
    let condition = result.document?.dialogs[0]?.nodes[0]?.lines[0]?.when;
    let depth = 0;
    while (condition?.kind === 'not') {
      condition = condition.condition;
      depth += 1;
    }
    expect(depth).toBe(500);
    expect(condition).toEqual({ kind: 'flag', id: 'deep', scope: 'world' });
  });

  it('reports a condition nested beyond the validator stack as too deep, without throwing', () => {
    let when: unknown = { flag: { id: 'deep' } };
    for (let i = 0; i < 50_000; i += 1) when = { not: when };
    const result = validateValue({
      opendialog: '0.1-draft',
      info: { title: 't' },
      dialogs: { d: { start: 'a', nodes: { a: { lines: [{ text: 'x', when }] } } } },
    });

    expect(result.ok).toBe(false);
    expect(result.diagnostics.map((d) => [d.code, d.layer])).toEqual([['ODS0007', 'syntax']]);
  });
});
