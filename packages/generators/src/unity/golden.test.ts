/**
 * Golden files, determinism, and the rules every emitted file must keep.
 *
 * Golden files are load-bearing (ADR-0001, after OpenQuestSpec ADR-0008): the
 * emitted runner is real logic, and this makes every change to it visible in
 * review. Output for the example, the harness document and every valid corpus
 * case is committed; any difference fails, including a file appearing or
 * disappearing.
 *
 * After a deliberate template change, regenerate and review the diff:
 *
 *   OPENDIALOG_UPDATE_GOLDEN=1 pnpm test
 */

import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseAndValidate, type DialogDocument } from '@opendialog/core';
import { describe, expect, it } from 'vitest';
import { generate, GENERATOR_VERSION, type EmittedFile } from '../index.js';
import { loadTemplates } from '../templates.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const PACKAGE_DIR = resolve(HERE, '../..');
const REPO_ROOT = resolve(PACKAGE_DIR, '../..');
const CORPUS_DIR = resolve(REPO_ROOT, 'packages/schema/corpus');
const EXAMPLE = resolve(REPO_ROOT, 'examples/arcanus-legends.json');
const HARNESS = resolve(PACKAGE_DIR, 'test/dotnet/harness.dialog.json');
const UPDATE = process.env['OPENDIALOG_UPDATE_GOLDEN'] === '1';

interface GoldenCase {
  readonly name: string;
  readonly source: string;
  readonly goldenDir: string;
}

const corpusManifest = JSON.parse(readFileSync(resolve(CORPUS_DIR, 'index.json'), 'utf8')) as {
  cases: { file: string; expect: string }[];
};

const CASES: readonly GoldenCase[] = [
  { name: 'examples/arcanus-legends.json', source: EXAMPLE, goldenDir: resolve(REPO_ROOT, 'examples/generated/unity/arcanus-legends') },
  { name: 'test/dotnet/harness.dialog.json', source: HARNESS, goldenDir: resolve(PACKAGE_DIR, 'golden/unity/harness') },
  ...corpusManifest.cases
    .filter((testCase) => testCase.expect === 'valid')
    .map((testCase) => ({
      name: `corpus/${testCase.file}`,
      source: resolve(CORPUS_DIR, testCase.file),
      goldenDir: resolve(PACKAGE_DIR, 'golden/unity/corpus', testCase.file.replace(/^valid\//, '').replace(/\.json$/, '')),
    })),
];

function load(path: string): DialogDocument {
  const result = parseAndValidate(readFileSync(path, 'utf8'), { file: path });
  if (!result.ok) throw new Error(`${path} is not valid: ${JSON.stringify(result.diagnostics)}`);
  return result.document;
}

function validValue(value: unknown): DialogDocument {
  const result = parseAndValidate(JSON.stringify(value));
  if (!result.ok) throw new Error(`fixture is not valid: ${JSON.stringify(result.diagnostics)}`);
  return result.document;
}

function listFiles(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => relative(dir, join(entry.parentPath, entry.name)).split('\\').join('/'))
    .sort();
}

function writeGolden(dir: string, files: readonly EmittedFile[]): void {
  rmSync(dir, { recursive: true, force: true });
  for (const file of files) {
    const path = resolve(dir, file.path);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, file.contents, 'utf8');
  }
}

function reverseKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(reverseKeys);
  if (value === null || typeof value !== 'object') return value;
  return Object.fromEntries(Object.entries(value).reverse().map(([key, item]) => [key, reverseKeys(item)]));
}

describe('golden files', () => {
  it('cover the example, the harness document and every valid corpus case', () => {
    expect(CASES.length).toBe(2 + corpusManifest.cases.filter((c) => c.expect === 'valid').length);
  });

  describe.each(CASES)('$name', (testCase) => {
    const files = generate('unity', load(testCase.source));
    if (UPDATE) writeGolden(testCase.goldenDir, files);

    it('emits exactly the committed set of files', () => {
      expect(files.map((file) => file.path)).toEqual(listFiles(testCase.goldenDir));
    });

    it.each(files.map((file) => [file.path, file] as const))('%s matches its golden file', (_, file) => {
      expect(file.contents).toBe(readFileSync(resolve(testCase.goldenDir, file.path), 'utf8'));
    });
  });
});

describe('determinism', () => {
  it('is byte-identical across two runs in one process', () => {
    expect(generate('unity', load(EXAMPLE))).toEqual(generate('unity', load(EXAMPLE)));
  });

  it('is byte-identical in a fresh process', () => {
    // Runs the BUILT packages, as a consumer would; `pnpm test` builds first.
    const script = `
      import { readFileSync } from 'node:fs';
      import { parseAndValidate } from '@opendialog/core';
      import { generate } from '@opendialog/generators';
      const result = parseAndValidate(readFileSync(process.argv[1], 'utf8'));
      process.stdout.write(JSON.stringify(generate('unity', result.document)));
    `;
    const run = spawnSync(process.execPath, ['--no-warnings', '--input-type=module', '-e', script, HARNESS], {
      cwd: resolve(REPO_ROOT, 'packages/cli'),
      encoding: 'utf8',
    });
    expect(run.status, run.stderr).toBe(0);
    expect(JSON.parse(run.stdout)).toEqual(generate('unity', load(HARNESS)));
  });

  it('does not depend on key order anywhere in the document', () => {
    for (const source of [EXAMPLE, HARNESS]) {
      const reversed = validValue(reverseKeys(JSON.parse(readFileSync(source, 'utf8'))));
      expect(generate('unity', reversed)).toEqual(generate('unity', load(source)));
    }
  });
});

describe('every emitted file', () => {
  const files = CASES.flatMap((testCase) => generate('unity', load(testCase.source)));

  it('carries the generated-code header with the spec and generator versions', () => {
    for (const file of files) {
      expect(file.contents.startsWith('// <auto-generated>\n'), file.path).toBe(true);
      expect(file.contents).toContain(`@opendialog/generators ${GENERATOR_VERSION} (target: unity)`);
      expect(file.contents).toContain('OpenDialogSpec 0.1-draft document');
      expect(file.contents).toContain('changes will be overwritten');
    }
  });

  it('contains no absolute path or user name', () => {
    for (const file of files) {
      expect(file.contents, file.path).not.toMatch(/\b[A-Za-z]:\\|\/(home|Users|tmp)\//);
      expect(file.contents, file.path).not.toContain(REPO_ROOT);
    }
  });

  it('contains no timestamp outside authored text', () => {
    // The Arcanus example's info.version is a date the author wrote; it is
    // content, not a build stamp. Everything else must be date-free.
    for (const file of generate('unity', load(HARNESS))) {
      expect(file.contents, file.path).not.toMatch(/\b20\d\d-\d\d-\d\d\b/);
    }
  });

  it('uses \\n line endings, ends with exactly one newline and has no trailing whitespace', () => {
    for (const file of files) {
      expect(file.contents, file.path).not.toContain('\r');
      expect(file.contents.endsWith('\n') && !file.contents.endsWith('\n\n'), file.path).toBe(true);
      expect(file.contents, file.path).not.toMatch(/[ \t]+\n/);
    }
  });

  it('references nothing but the C# base library — no runtime package, no UnityEngine', () => {
    for (const file of files) {
      const usings = [...file.contents.matchAll(/^using ([\w.]+);$/gm)].map((match) => match[1]);
      for (const namespace of usings) expect(namespace, file.path).toMatch(/^System(\.|$)/);
      expect(file.contents, file.path).not.toMatch(/UnityEngine|UnityEditor/);
    }
  });

  it('is returned sorted by path', () => {
    for (const testCase of CASES) {
      const paths = generate('unity', load(testCase.source)).map((file) => file.path);
      expect(paths).toEqual([...paths].sort());
    }
  });
});

describe('x- extensions are carried, never interpreted', () => {
  const base = { opendialog: '0.1-draft', info: { title: 't' }, dialogs: { d: { start: 'a', nodes: { a: {} } } } };

  it('changing only an extension value changes only that value in the output', () => {
    const withValue = (value: unknown): EmittedFile[] => generate('unity', validValue({ ...base, 'x-studio-flag': value }));
    const before = withValue({ mode: 'alpha' });
    const after = withValue({ mode: 'omega' });
    const changed = before.filter((file, i) => file.contents !== after[i]?.contents);

    expect(changed.map((file) => file.path)).toEqual(['DialogCatalog.cs']);
    expect(changed[0]?.contents.replace('alpha', 'omega')).toBe(after.find((file) => file.path === 'DialogCatalog.cs')?.contents);
  });
});

describe('references are emitted as data (OpenGameSpec ADR-0004 §6)', () => {
  it('as EntityRef(kind, id), with a null kind for an unqualified reference', () => {
    const files = generate(
      'unity',
      validValue({
        opendialog: '0.1-draft',
        info: { title: 't' },
        dialogs: { d: { start: 'a', nodes: { a: { effects: [{ complete: 'quest-objective:q/o' }, { open: 'shop' }] } } } },
      }),
    );
    const dialog = files.find((file) => file.path === 'Dialogs/DDialog.cs')?.contents ?? '';
    expect(dialog).toContain('EffectData.Complete(new EntityRef("quest-objective", "q/o"))');
    expect(dialog).toContain('EffectData.Open(new EntityRef(null, "shop"))');
  });
});

describe('templates', () => {
  it('fail loudly on a field the view model does not have, rather than rendering it empty', () => {
    const templates = loadTemplates('unity', ['dialog.cs'], ['header.cs', 'extension.cs']);
    expect(() => templates.render('dialog.cs', { header: { specVersion: 'x', generatorVersion: 'y' } })).toThrow();
  });

  it('refuse a namespace that is not C#', () => {
    expect(() => generate('unity', load(HARNESS), { namespace: 'a b' })).toThrow();
  });
});
