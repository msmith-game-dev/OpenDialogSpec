/**
 * The rules JSON Schema cannot express (SPECIFICATION.md, SEM-1 to SEM-8), run
 * over a catalogue: the set of documents validated together (OpenGameSpec
 * ADR-0004 §3). A single document is a catalogue of one.
 *
 * Runs only on documents that already validated structurally, so the shapes
 * relied on here are guaranteed by the schema rather than assumed.
 *
 * Every traversal uses an explicit stack. Conditions nest (`all`, `any`, `not`)
 * and nodes chain, and a recursive walk would overflow the call stack on a
 * well-formed document at a depth that varies by machine — an exception
 * escaping core breaches ADR-0001 (OpenQuestSpec ADR-0007).
 */

import { createDiagnostic, joinPointer, type Diagnostic, type DiagnosticCode } from './diagnostic.js';
import type { PositionIndex } from './parse.js';
import { bareId, readReference, type OwnKind } from './references.js';

type Raw = Record<string, unknown>;

export interface CatalogueMember {
  readonly value: unknown;
  readonly positions: PositionIndex;
}

/** A reference to a family kind no document in this catalogue can define. */
export interface UncheckedReference {
  /** Index of the document in the catalogue. */
  readonly document: number;
  readonly pointer: string;
  readonly reference: string;
  readonly kind: string;
}

export interface CatalogueCheck {
  /** One list per member, in input order. */
  readonly diagnostics: readonly (readonly Diagnostic[])[];
  readonly unchecked: readonly UncheckedReference[];
}

export function checkCatalogue(members: readonly CatalogueMember[]): CatalogueCheck {
  const diagnostics: Diagnostic[][] = members.map(() => []);
  const unchecked: UncheckedReference[] = [];

  const report = (index: number, code: DiagnosticCode, pointer: string, message: string, hint?: string): void => {
    const member = members[index] as CatalogueMember;
    const loc = member.positions.locate(pointer);
    (diagnostics[index] as Diagnostic[]).push(
      createDiagnostic({ code, message, pointer, ...(loc ? { loc } : {}), ...(hint ? { hint } : {}) }),
    );
  };

  // SEM-8 first: the index every reference check resolves against.
  const speakers = new Set<string>();
  const dialogs = new Map<string, Raw>();
  members.forEach((member, index) => {
    const document = member.value as Raw;
    for (const id of Object.keys((document['speakers'] as Raw | undefined) ?? {})) {
      if (speakers.has(id)) {
        report(index, 'ODS0015', joinPointer('/speakers', id), `Speaker ${id} is defined by another document in the catalogue`);
      }
      speakers.add(id);
    }
    for (const [id, dialog] of Object.entries(document['dialogs'] as Raw)) {
      if (dialogs.has(id)) {
        report(index, 'ODS0015', joinPointer('/dialogs', id), `Dialog ${id} is defined by another document in the catalogue`);
      }
      dialogs.set(id, dialog as Raw);
    }
  });

  const resolves = (kind: OwnKind, id: string): boolean => {
    if (kind === 'speaker') return speakers.has(id);
    if (kind === 'dialog') return dialogs.has(id);
    const slash = id.indexOf('/');
    if (slash === -1 || id.indexOf('/', slash + 1) !== -1) return false;
    const nodes = dialogs.get(id.slice(0, slash))?.['nodes'] as Raw | undefined;
    return nodes !== undefined && Object.hasOwn(nodes, id.slice(slash + 1));
  };

  members.forEach((member, index) => {
    const document = member.value as Raw;

    const openSlot = (value: string, pointer: string): void => {
      const reference = readReference(value);
      if (reference.form === 'own' && !resolves(reference.kind as OwnKind, reference.id)) {
        report(index, 'ODS0014', pointer, `${value} does not resolve to a ${reference.kind} in the catalogue`);
      }
      if (reference.form === 'foreign') {
        unchecked.push({ document: index, pointer, reference: value, kind: reference.kind as string });
      }
    };

    for (const [id, speaker] of Object.entries((document['speakers'] as Raw | undefined) ?? {})) {
      const character = (speaker as Raw)['character'];
      if (typeof character === 'string') openSlot(character, joinPointer('/speakers', id, 'character'));
    }

    for (const [dialogId, rawDialog] of Object.entries(document['dialogs'] as Raw)) {
      checkDialog(dialogId, rawDialog as Raw, joinPointer('/dialogs', dialogId), {
        report: (code, pointer, message, hint) => report(index, code, pointer, message, hint),
        speakerExists: (id) => speakers.has(id),
        openSlot,
      });
    }
  });

  return { diagnostics, unchecked };
}

interface DialogContext {
  readonly report: (code: DiagnosticCode, pointer: string, message: string, hint?: string) => void;
  readonly speakerExists: (id: string) => boolean;
  readonly openSlot: (value: string, pointer: string) => void;
}

function checkDialog(dialogId: string, dialog: Raw, pointer: string, context: DialogContext): void {
  const nodes = dialog['nodes'] as Raw;
  const nodeExists = (id: string): boolean => Object.hasOwn(nodes, id);
  const { report } = context;

  const nodeReference = (id: string, at: string): void => {
    if (!nodeExists(id)) {
      report('ODS0008', at, `${id} is not a node of dialog ${dialogId}`, 'Node references are dialog-local bare ids');
    }
  };

  const speakerReference = (value: string, at: string): void => {
    const id = bareId(value);
    if (!context.speakerExists(id)) report('ODS0009', at, `Speaker ${id} is not defined in the catalogue`);
  };

  // SEM-1, SEM-2, SEM-3 at dialog level
  nodeReference(dialog['start'] as string, joinPointer(pointer, 'start'));
  const defaultSpeaker = dialog['speaker'] as string | undefined;
  if (defaultSpeaker !== undefined) speakerReference(defaultSpeaker, joinPointer(pointer, 'speaker'));
  if (dialog['everyday'] === true && defaultSpeaker === undefined) {
    report('ODS0010', joinPointer(pointer, 'everyday'), `Everyday dialog ${dialogId} names no speaker`, 'An everyday dialog is picked by its speaker');
  }
  if (dialog['when'] !== undefined) checkCondition(dialog['when'], joinPointer(pointer, 'when'), context);

  const keys = new Map<string, string>();
  const claimKey = (id: unknown, at: string): void => {
    if (typeof id !== 'string') return;
    const first = keys.get(id);
    if (first !== undefined) {
      report('ODS0012', at, `Id ${id} is already used in dialog ${dialogId} at ${first}`, 'Line and choice ids share one localization key space per dialog');
      return;
    }
    keys.set(id, at);
  };

  for (const [nodeId, rawNode] of Object.entries(nodes)) {
    const node = rawNode as Raw;
    const nodePointer = joinPointer(pointer, 'nodes', nodeId);

    checkEffects(node['effects'], joinPointer(nodePointer, 'effects'), context);

    ((node['lines'] as Raw[] | undefined) ?? []).forEach((line, i) => {
      const linePointer = joinPointer(nodePointer, 'lines', i);
      claimKey(line['id'], joinPointer(linePointer, 'id'));
      const speaker = line['speaker'] as string | undefined;
      if (speaker !== undefined) speakerReference(speaker, joinPointer(linePointer, 'speaker'));
      else if (defaultSpeaker === undefined) {
        report('ODS0010', linePointer, `Line has no speaker, and dialog ${dialogId} has no default speaker`);
      }
      if (line['when'] !== undefined) checkCondition(line['when'], joinPointer(linePointer, 'when'), context);
    });

    if (typeof node['next'] === 'string') nodeReference(node['next'], joinPointer(nodePointer, 'next'));

    ((node['choices'] as Raw[] | undefined) ?? []).forEach((choice, i) => {
      const choicePointer = joinPointer(nodePointer, 'choices', i);
      claimKey(choice['id'], joinPointer(choicePointer, 'id'));
      if (choice['when'] !== undefined) checkCondition(choice['when'], joinPointer(choicePointer, 'when'), context);
      checkEffects(choice['effects'], joinPointer(choicePointer, 'effects'), context);
      if (typeof choice['next'] === 'string') nodeReference(choice['next'], joinPointer(choicePointer, 'next'));
    });

    const branch = node['branch'] as Raw | undefined;
    if (branch !== undefined) {
      (branch['cases'] as Raw[]).forEach((branchCase, i) => {
        const casePointer = joinPointer(nodePointer, 'branch', 'cases', i);
        if (branchCase['when'] !== undefined) checkCondition(branchCase['when'], joinPointer(casePointer, 'when'), context);
        nodeReference(branchCase['next'] as string, joinPointer(casePointer, 'next'));
      });
      if (typeof branch['otherwise'] === 'string') {
        nodeReference(branch['otherwise'], joinPointer(nodePointer, 'branch', 'otherwise'));
      }
    }
  }

  checkNoAutomaticCycle(dialogId, nodes, pointer, report);
}

/** SEM-4 and SEM-7 inside a condition tree, walked with an explicit stack. */
function checkCondition(root: unknown, rootPointer: string, context: DialogContext): void {
  const stack: { condition: Raw; pointer: string }[] = [{ condition: root as Raw, pointer: rootPointer }];

  while (stack.length > 0) {
    const { condition, pointer } = stack.pop() as { condition: Raw; pointer: string };
    const [key, value] = Object.entries(condition)[0] as [string, unknown];

    if (key === 'hour') {
      const { from, to } = value as { from: number; to: number };
      if (from === to) {
        context.report('ODS0011', joinPointer(pointer, 'hour'), `Hour window from ${from} to ${to} is empty`, 'The whole day is from 0 to 24');
      }
    } else if (key === 'state' || key === 'has') {
      context.openSlot((value as Raw)['ref'] as string, joinPointer(pointer, key, 'ref'));
    } else if (key === 'all' || key === 'any') {
      const children = value as Raw[];
      for (let i = children.length - 1; i >= 0; i -= 1) {
        stack.push({ condition: children[i] as Raw, pointer: joinPointer(pointer, key, i) });
      }
    } else if (key === 'not') {
      stack.push({ condition: value as Raw, pointer: joinPointer(pointer, 'not') });
    }
  }
}

/** SEM-7 inside a list of effects. */
function checkEffects(effects: unknown, pointer: string, context: DialogContext): void {
  ((effects as Raw[] | undefined) ?? []).forEach((effect, i) => {
    const [key, value] = Object.entries(effect)[0] as [string, unknown];
    const at = joinPointer(pointer, i, key);
    if (key === 'start' || key === 'complete' || key === 'open') context.openSlot(value as string, at);
    else if (key === 'give' || key === 'take') context.openSlot((value as Raw)['ref'] as string, joinPointer(at, 'ref'));
  });
}

/**
 * SEM-6 — nodes with no lines and no choices move on without the player; a
 * cycle made only of such nodes never waits and is invalid. A self-reference is
 * a cycle and the traversal makes no special case for it. Edges to missing
 * nodes are SEM-1's problem and are skipped here.
 */
function checkNoAutomaticCycle(
  dialogId: string,
  nodes: Raw,
  pointer: string,
  report: DialogContext['report'],
): void {
  const automaticEdges = (id: string): string[] => {
    const node = nodes[id] as Raw;
    const waits = ((node['lines'] as unknown[] | undefined)?.length ?? 0) > 0 || node['choices'] !== undefined;
    if (waits) return [];
    const edges: string[] = [];
    if (typeof node['next'] === 'string') edges.push(node['next']);
    const branch = node['branch'] as Raw | undefined;
    if (branch !== undefined) {
      for (const branchCase of branch['cases'] as Raw[]) edges.push(branchCase['next'] as string);
      if (typeof branch['otherwise'] === 'string') edges.push(branch['otherwise']);
    }
    return edges.filter((edge) => Object.hasOwn(nodes, edge));
  };

  const state = new Map<string, 'visiting' | 'done'>();
  const reported = new Set<string>();

  for (const root of Object.keys(nodes)) {
    const stack: { id: string; phase: 'enter' | 'leave' }[] = [{ id: root, phase: 'enter' }];
    const path: string[] = [];

    while (stack.length > 0) {
      const frame = stack.pop() as { id: string; phase: 'enter' | 'leave' };
      if (frame.phase === 'leave') {
        state.set(frame.id, 'done');
        path.pop();
        continue;
      }
      const visited = state.get(frame.id);
      if (visited === 'done') continue;
      if (visited === 'visiting') {
        if (!reported.has(frame.id)) {
          reported.add(frame.id);
          const cycle = [...path.slice(path.indexOf(frame.id)), frame.id];
          report(
            'ODS0013',
            joinPointer(pointer, 'nodes', frame.id),
            cycle.length === 2
              ? `Node ${frame.id} of dialog ${dialogId} leads to itself without waiting for the player`
              : `Nodes of dialog ${dialogId} loop without waiting for the player: ${cycle.join(' -> ')}`,
            'Give one of these nodes a line or choices, or break the loop',
          );
        }
        continue;
      }
      state.set(frame.id, 'visiting');
      path.push(frame.id);
      stack.push({ id: frame.id, phase: 'leave' });
      const edges = automaticEdges(frame.id);
      for (let i = edges.length - 1; i >= 0; i -= 1) stack.push({ id: edges[i] as string, phase: 'enter' });
    }
  }
}
