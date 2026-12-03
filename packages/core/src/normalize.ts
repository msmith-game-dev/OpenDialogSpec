/**
 * Turns a validated document into the DialogDocument view model.
 *
 * - Keyed maps (speakers, dialogs, nodes) become arrays SORTED BY ID, in
 *   codepoint order, so no generator can depend on encounter order.
 * - Arrays whose order means something (lines, choices, branch cases, effects,
 *   all/any) keep it.
 * - Defaults the specification states are applied here, once: `everyday`
 *   false, `priority` 0, `scope` world, `count` 1, `setFlag.value` true,
 *   `info.language` en, a line's speaker from its dialog.
 * - Every line and choice gets its localization key (ADR-0005).
 * - `x-` values and `signal.params` are copied UNTOUCHED: the first is vendor
 *   territory nothing may interpret, the second the host's.
 */

import { bareId, readReference, type Reference } from './references.js';

export type Extensions = Readonly<Record<string, unknown>>;

export interface DialogDocument {
  readonly specVersion: string;
  readonly info: DocumentInfo;
  /** Sorted by id. */
  readonly speakers: readonly Speaker[];
  /** Sorted by id. */
  readonly dialogs: readonly Dialog[];
  readonly extensions: Extensions;
}

export interface DocumentInfo {
  readonly title: string;
  readonly version?: string;
  readonly description?: string;
  /** BCP 47; `en` when the document does not say. */
  readonly language: string;
}

export interface Speaker {
  readonly id: string;
  readonly name: string;
  readonly title?: string;
  readonly description?: string;
  readonly character?: Reference;
  readonly extensions: Extensions;
}

export interface Dialog {
  readonly id: string;
  readonly description?: string;
  /** The default speaker id, without qualifier. */
  readonly speaker?: string;
  readonly everyday: boolean;
  readonly priority: number;
  readonly when?: Condition;
  readonly start: string;
  /** Sorted by id. */
  readonly nodes: readonly DialogNode[];
  readonly extensions: Extensions;
}

export interface DialogNode {
  readonly id: string;
  readonly description?: string;
  readonly effects: readonly Effect[];
  readonly lines: readonly Line[];
  readonly exit: Exit;
  readonly extensions: Extensions;
}

export type Exit =
  | { readonly kind: 'end' }
  | { readonly kind: 'next'; readonly next: string }
  | { readonly kind: 'choices'; readonly choices: readonly Choice[]; readonly fallback?: string }
  | {
      readonly kind: 'branch';
      readonly select: 'first' | 'random';
      readonly cases: readonly BranchCase[];
      readonly otherwise?: string;
    };

export interface Line {
  /** Localization key: `dialog/id`, or `dialog/node/index` when the line has no id. */
  readonly key: string;
  readonly id?: string;
  /** Resolved: the line's own speaker, else its dialog's (SEM-3 guarantees one). */
  readonly speaker: string;
  readonly text: string;
  readonly emotion?: string;
  readonly when?: Condition;
  readonly extensions: Extensions;
}

export interface Choice {
  /** Localization key: `dialog/id`, or `dialog/node/c<index>`. */
  readonly key: string;
  readonly id?: string;
  readonly text: string;
  readonly when?: Condition;
  readonly effects: readonly Effect[];
  readonly next?: string;
  readonly extensions: Extensions;
}

export interface BranchCase {
  readonly when?: Condition;
  readonly next: string;
}

export type FlagScope = 'world' | 'player';

export type Condition =
  | { readonly kind: 'hour'; readonly from: number; readonly to: number }
  | { readonly kind: 'flag'; readonly id: string; readonly scope: FlagScope }
  | { readonly kind: 'state'; readonly ref: Reference; readonly is: string }
  | { readonly kind: 'has'; readonly ref: Reference; readonly count: number }
  | { readonly kind: 'all' | 'any'; readonly conditions: readonly Condition[] }
  | { readonly kind: 'not'; readonly condition: Condition };

export type Effect =
  | { readonly kind: 'start' | 'complete' | 'open'; readonly ref: Reference }
  | { readonly kind: 'setFlag'; readonly id: string; readonly scope: FlagScope; readonly value: boolean }
  | { readonly kind: 'give' | 'take'; readonly ref: Reference; readonly count: number }
  | { readonly kind: 'signal'; readonly type: string; readonly params: Readonly<Record<string, unknown>> };

type Raw = Record<string, unknown>;

const EXTENSION_PREFIX = 'x-';

export function normalize(value: unknown): DialogDocument {
  const raw = value as Raw;
  const info = raw['info'] as Raw;

  return {
    specVersion: raw['opendialog'] as string,
    info: {
      title: info['title'] as string,
      ...optionalString('version', info),
      ...optionalString('description', info),
      language: typeof info['language'] === 'string' ? info['language'] : 'en',
    },
    speakers: byId((raw['speakers'] as Raw | undefined) ?? {}).map(([id, speaker]) => normalizeSpeaker(id, speaker as Raw)),
    dialogs: byId(raw['dialogs'] as Raw).map(([id, dialog]) => normalizeDialog(id, dialog as Raw)),
    extensions: extensionsOf(raw),
  };
}

function normalizeSpeaker(id: string, raw: Raw): Speaker {
  return {
    id,
    name: raw['name'] as string,
    ...optionalString('title', raw),
    ...optionalString('description', raw),
    ...(typeof raw['character'] === 'string' ? { character: readReference(raw['character']) } : {}),
    extensions: extensionsOf(raw),
  };
}

function normalizeDialog(id: string, raw: Raw): Dialog {
  const speaker = typeof raw['speaker'] === 'string' ? bareId(raw['speaker']) : undefined;
  return {
    id,
    ...optionalString('description', raw),
    ...(speaker !== undefined ? { speaker } : {}),
    everyday: raw['everyday'] === true,
    priority: typeof raw['priority'] === 'number' ? raw['priority'] : 0,
    ...(raw['when'] !== undefined ? { when: normalizeCondition(raw['when']) } : {}),
    start: raw['start'] as string,
    nodes: byId(raw['nodes'] as Raw).map(([nodeId, node]) => normalizeNode(id, speaker, nodeId, node as Raw)),
    extensions: extensionsOf(raw),
  };
}

function normalizeNode(dialogId: string, dialogSpeaker: string | undefined, id: string, raw: Raw): DialogNode {
  const lines = ((raw['lines'] as Raw[] | undefined) ?? []).map((line, index): Line => {
    const lineId = typeof line['id'] === 'string' ? line['id'] : undefined;
    const speaker = typeof line['speaker'] === 'string' ? bareId(line['speaker']) : (dialogSpeaker as string);
    return {
      key: lineId !== undefined ? `${dialogId}/${lineId}` : `${dialogId}/${id}/${index}`,
      ...(lineId !== undefined ? { id: lineId } : {}),
      speaker,
      text: line['text'] as string,
      ...optionalString('emotion', line),
      ...(line['when'] !== undefined ? { when: normalizeCondition(line['when']) } : {}),
      extensions: extensionsOf(line),
    };
  });

  return {
    id,
    ...optionalString('description', raw),
    effects: normalizeEffects(raw['effects']),
    lines,
    exit: normalizeExit(dialogId, id, raw),
    extensions: extensionsOf(raw),
  };
}

function normalizeExit(dialogId: string, nodeId: string, raw: Raw): Exit {
  const next = typeof raw['next'] === 'string' ? raw['next'] : undefined;
  const choices = raw['choices'] as Raw[] | undefined;
  const branch = raw['branch'] as Raw | undefined;

  if (choices !== undefined) {
    return {
      kind: 'choices',
      choices: choices.map((choice, index): Choice => {
        const choiceId = typeof choice['id'] === 'string' ? choice['id'] : undefined;
        return {
          key: choiceId !== undefined ? `${dialogId}/${choiceId}` : `${dialogId}/${nodeId}/c${index}`,
          ...(choiceId !== undefined ? { id: choiceId } : {}),
          text: choice['text'] as string,
          ...(choice['when'] !== undefined ? { when: normalizeCondition(choice['when']) } : {}),
          effects: normalizeEffects(choice['effects']),
          ...optionalString('next', choice),
          extensions: extensionsOf(choice),
        };
      }),
      ...(next !== undefined ? { fallback: next } : {}),
    };
  }
  if (branch !== undefined) {
    return {
      kind: 'branch',
      select: branch['select'] as 'first' | 'random',
      cases: (branch['cases'] as Raw[]).map((branchCase) => ({
        ...(branchCase['when'] !== undefined ? { when: normalizeCondition(branchCase['when']) } : {}),
        next: branchCase['next'] as string,
      })),
      ...optionalString('otherwise', branch),
    };
  }
  if (next !== undefined) return { kind: 'next', next };
  return { kind: 'end' };
}

/**
 * Conditions nest, so they are rebuilt bottom-up with an explicit stack
 * rather than by recursion (see semantic.ts).
 */
export function normalizeCondition(root: unknown): Condition {
  interface Frame {
    readonly raw: Raw;
    readonly children: unknown[];
    expanded: boolean;
  }
  const results: Condition[] = [];
  const stack: Frame[] = [{ raw: root as Raw, children: [], expanded: false }];

  while (stack.length > 0) {
    const frame = stack[stack.length - 1] as Frame;
    const [key, value] = Object.entries(frame.raw)[0] as [string, unknown];
    const nested = key === 'all' || key === 'any' ? (value as Raw[]) : key === 'not' ? [value as Raw] : [];

    if (!frame.expanded && nested.length > 0) {
      frame.expanded = true;
      for (let i = nested.length - 1; i >= 0; i -= 1) {
        stack.push({ raw: nested[i] as Raw, children: [], expanded: false });
      }
      continue;
    }

    stack.pop();
    const children = results.splice(results.length - nested.length, nested.length);
    results.push(leafOrComposite(key, value, children));
  }

  return results[0] as Condition;
}

function leafOrComposite(key: string, value: unknown, children: Condition[]): Condition {
  const body = value as Raw;
  switch (key) {
    case 'hour':
      return { kind: 'hour', from: body['from'] as number, to: body['to'] as number };
    case 'flag':
      return { kind: 'flag', id: body['id'] as string, scope: scopeOf(body) };
    case 'state':
      return { kind: 'state', ref: readReference(body['ref'] as string), is: body['is'] as string };
    case 'has':
      return { kind: 'has', ref: readReference(body['ref'] as string), count: countOf(body) };
    case 'all':
    case 'any':
      return { kind: key, conditions: children };
    case 'not':
      return { kind: 'not', condition: children[0] as Condition };
    default:
      throw new Error(`Unknown condition '${key}' in a schema-valid document`);
  }
}

function normalizeEffects(raw: unknown): Effect[] {
  return ((raw as Raw[] | undefined) ?? []).map((effect): Effect => {
    const [key, value] = Object.entries(effect)[0] as [string, unknown];
    const body = value as Raw;
    switch (key) {
      case 'start':
      case 'complete':
      case 'open':
        return { kind: key, ref: readReference(value as string) };
      case 'setFlag':
        return { kind: 'setFlag', id: body['id'] as string, scope: scopeOf(body), value: body['value'] !== false };
      case 'give':
      case 'take':
        return { kind: key, ref: readReference(body['ref'] as string), count: countOf(body) };
      case 'signal':
        return { kind: 'signal', type: body['type'] as string, params: (body['params'] as Raw | undefined) ?? {} };
      default:
        throw new Error(`Unknown effect '${key}' in a schema-valid document`);
    }
  });
}

function scopeOf(body: Raw): FlagScope {
  return body['scope'] === 'player' ? 'player' : 'world';
}

function countOf(body: Raw): number {
  return typeof body['count'] === 'number' ? body['count'] : 1;
}

/** Codepoint order, never locale order: output must not depend on the machine. */
export function compareIds(left: string, right: string): number {
  if (left < right) return -1;
  return left > right ? 1 : 0;
}

function byId(collection: Raw): [string, unknown][] {
  return Object.entries(collection).sort(([left], [right]) => compareIds(left, right));
}

function extensionsOf(raw: Raw): Extensions {
  return Object.fromEntries(
    Object.entries(raw)
      .filter(([key]) => key.startsWith(EXTENSION_PREFIX))
      .sort(([left], [right]) => compareIds(left, right)),
  );
}

function optionalString<K extends string>(key: K, raw: Raw): Record<K, string> | Record<string, never> {
  const value = raw[key];
  return typeof value === 'string' ? ({ [key]: value } as Record<K, string>) : {};
}
