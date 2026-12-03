/**
 * DialogDocument → the typed view models the Unity templates render.
 *
 * Every decision about WHAT to emit is made here, in TypeScript, where it is
 * typed and unit-tested (ADR-0001, after OpenQuestSpec ADR-0003). Templates
 * receive finished C# literals and lists to iterate; they never choose.
 *
 * Conditions and effects become finished C# expressions here — a condition is
 * a tree, and building it in a template would need recursion and branching
 * Handlebars must not do. Ordering is inherited from `core`. Foreign
 * references are emitted as `EntityRef(kind, id)` data, never another
 * generator's symbols (OpenGameSpec ADR-0004 §6). `x-` values become
 * canonical JSON and are never interpreted.
 */

import type {
  Condition,
  Dialog,
  DialogDocument,
  DialogNode,
  Effect,
  Extensions,
  FlagScope,
  Reference,
  Speaker,
} from '@opendialog/core';
import { canonicalJson, csBool, csDouble, csInt, csString, docLines } from './csharp.js';
import { dialogClassName, nodeConstName, speakerConstName } from './naming.js';

export interface HeaderView {
  readonly specVersion: string;
  readonly generatorVersion: string;
}

export interface ExtensionView {
  readonly keyLiteral: string;
  readonly jsonLiteral: string;
}

export interface SpeakerView {
  readonly constName: string;
  readonly idLiteral: string;
  readonly nameLiteral: string;
  readonly titleLiteral: string;
  readonly descriptionLiteral: string;
  readonly characterLiteral: string;
  readonly summaryLines: readonly string[];
  readonly extensions: readonly ExtensionView[];
}

export interface LineView {
  readonly keyLiteral: string;
  readonly idLiteral: string;
  readonly speakerLiteral: string;
  readonly textLiteral: string;
  readonly emotionLiteral: string;
  readonly whenLiteral: string;
  readonly extensions: readonly ExtensionView[];
}

export interface ChoiceView {
  readonly keyLiteral: string;
  readonly idLiteral: string;
  readonly textLiteral: string;
  readonly whenLiteral: string;
  readonly effects: readonly string[];
  readonly nextLiteral: string;
  readonly extensions: readonly ExtensionView[];
}

export interface CaseView {
  readonly whenLiteral: string;
  readonly nextConst: string;
}

export interface NodeView {
  readonly constName: string;
  readonly idLiteral: string;
  readonly descriptionLiteral: string;
  readonly summaryLines: readonly string[];
  readonly effects: readonly string[];
  readonly lines: readonly LineView[];
  readonly exitKind: 'End' | 'Next' | 'Choices' | 'Branch';
  readonly nextLiteral: string;
  readonly choices: readonly ChoiceView[];
  readonly select: 'First' | 'Random';
  readonly cases: readonly CaseView[];
  readonly extensions: readonly ExtensionView[];
}

export interface DialogView {
  readonly className: string;
  readonly idLiteral: string;
  readonly descriptionLiteral: string;
  readonly speakerLiteral: string;
  readonly everydayLiteral: string;
  readonly priorityLiteral: string;
  readonly whenLiteral: string;
  readonly startConst: string;
  readonly summaryLines: readonly string[];
  readonly nodes: readonly NodeView[];
  readonly extensions: readonly ExtensionView[];
}

export interface CatalogView {
  readonly specVersionLiteral: string;
  readonly generatorVersionLiteral: string;
  readonly titleLiteral: string;
  readonly versionLiteral: string;
  readonly descriptionLiteral: string;
  readonly languageLiteral: string;
  readonly summaryLines: readonly string[];
  readonly extensions: readonly ExtensionView[];
  readonly dialogs: readonly { readonly className: string }[];
}

export interface FileView {
  readonly header: HeaderView;
  readonly namespace: string;
}

export interface DialogFileView extends FileView {
  readonly dialog: DialogView;
}

export interface CatalogFileView extends FileView {
  readonly catalog: CatalogView;
}

export interface SpeakersFileView extends FileView {
  readonly speakers: readonly SpeakerView[];
}

export function catalogView(document: DialogDocument, generatorVersion: string): CatalogView {
  return {
    specVersionLiteral: csString(document.specVersion),
    generatorVersionLiteral: csString(generatorVersion),
    titleLiteral: csString(document.info.title),
    versionLiteral: csString(document.info.version),
    descriptionLiteral: csString(document.info.description),
    languageLiteral: csString(document.info.language),
    summaryLines: docLines(document.info.title, document.info.description),
    extensions: extensionViews(document.extensions),
    dialogs: document.dialogs.map((dialog) => ({ className: dialogClassName(dialog.id) })),
  };
}

export function speakerView(speaker: Speaker): SpeakerView {
  const label = speaker.title === undefined ? speaker.name : `${speaker.name}, ${speaker.title}`;
  return {
    constName: speakerConstName(speaker.id),
    idLiteral: csString(speaker.id),
    nameLiteral: csString(speaker.name),
    titleLiteral: csString(speaker.title),
    descriptionLiteral: csString(speaker.description),
    characterLiteral: speaker.character === undefined ? 'null' : entityRef(speaker.character),
    summaryLines: docLines(label, speaker.description),
    extensions: extensionViews(speaker.extensions),
  };
}

export function dialogView(dialog: Dialog): DialogView {
  const kind = dialog.everyday ? 'everyday' : 'scripted';
  return {
    className: dialogClassName(dialog.id),
    idLiteral: csString(dialog.id),
    descriptionLiteral: csString(dialog.description),
    speakerLiteral: speakerLiteral(dialog.speaker),
    everydayLiteral: csBool(dialog.everyday),
    priorityLiteral: csInt(dialog.priority),
    whenLiteral: conditionLiteral(dialog.when),
    startConst: nodeConstName(dialog.start),
    summaryLines: docLines(`${dialog.id} (${kind})`, dialog.description),
    nodes: dialog.nodes.map((node) => nodeView(node)),
    extensions: extensionViews(dialog.extensions),
  };
}

function nodeView(node: DialogNode): NodeView {
  const exit = node.exit;
  const firstLine = node.lines[0]?.text;
  const base = {
    constName: nodeConstName(node.id),
    idLiteral: csString(node.id),
    descriptionLiteral: csString(node.description),
    summaryLines: docLines(firstLine === undefined ? node.id : `${node.id}: "${firstLine}"`, node.description),
    effects: node.effects.map(effectLiteral),
    lines: node.lines.map((line) => ({
      keyLiteral: csString(line.key),
      idLiteral: csString(line.id),
      speakerLiteral: speakerLiteral(line.speaker),
      textLiteral: csString(line.text),
      emotionLiteral: csString(line.emotion),
      whenLiteral: conditionLiteral(line.when),
      extensions: extensionViews(line.extensions),
    })),
    extensions: extensionViews(node.extensions),
    choices: [] as ChoiceView[],
    cases: [] as CaseView[],
    select: 'First' as const,
  };

  switch (exit.kind) {
    case 'end':
      return { ...base, exitKind: 'End', nextLiteral: 'null' };
    case 'next':
      return { ...base, exitKind: 'Next', nextLiteral: nodeConstName(exit.next) };
    case 'choices':
      return {
        ...base,
        exitKind: 'Choices',
        nextLiteral: exit.fallback === undefined ? 'null' : nodeConstName(exit.fallback),
        choices: exit.choices.map((choice) => ({
          keyLiteral: csString(choice.key),
          idLiteral: csString(choice.id),
          textLiteral: csString(choice.text),
          whenLiteral: conditionLiteral(choice.when),
          effects: choice.effects.map(effectLiteral),
          nextLiteral: choice.next === undefined ? 'null' : nodeConstName(choice.next),
          extensions: extensionViews(choice.extensions),
        })),
      };
    case 'branch':
      return {
        ...base,
        exitKind: 'Branch',
        nextLiteral: exit.otherwise === undefined ? 'null' : nodeConstName(exit.otherwise),
        select: exit.select === 'random' ? 'Random' : 'First',
        cases: exit.cases.map((branchCase) => ({
          whenLiteral: conditionLiteral(branchCase.when),
          nextConst: nodeConstName(branchCase.next),
        })),
      };
  }
}

/** A speaker id as its typed constant: a removed speaker is a compile error. */
function speakerLiteral(speakerId: string | undefined): string {
  return speakerId === undefined ? 'null' : `DialogSpeakers.${speakerConstName(speakerId)}`;
}

export function entityRef(reference: Reference): string {
  return `new EntityRef(${csString(reference.kind ?? undefined)}, ${csString(reference.id)})`;
}

function scopeLiteral(scope: FlagScope): string {
  return scope === 'player' ? 'DialogFlagScope.Player' : 'DialogFlagScope.World';
}

/**
 * A condition as a C# expression. Conditions nest, so the expression is built
 * bottom-up with an explicit stack rather than by recursion.
 */
export function conditionLiteral(root: Condition | undefined): string {
  if (root === undefined) return 'null';

  interface Frame {
    readonly condition: Condition;
    expanded: boolean;
  }
  const done: string[] = [];
  const stack: Frame[] = [{ condition: root, expanded: false }];

  while (stack.length > 0) {
    const frame = stack[stack.length - 1] as Frame;
    const condition = frame.condition;
    const children =
      condition.kind === 'all' || condition.kind === 'any'
        ? condition.conditions
        : condition.kind === 'not'
          ? [condition.condition]
          : [];

    if (!frame.expanded && children.length > 0) {
      frame.expanded = true;
      for (let i = children.length - 1; i >= 0; i -= 1) stack.push({ condition: children[i] as Condition, expanded: false });
      continue;
    }

    stack.pop();
    const operands = done.splice(done.length - children.length, children.length);
    done.push(leafLiteral(condition, operands));
  }

  return done[0] as string;
}

function leafLiteral(condition: Condition, operands: readonly string[]): string {
  switch (condition.kind) {
    case 'hour':
      return `ConditionData.Hour(${csDouble(condition.from)}, ${csDouble(condition.to)})`;
    case 'flag':
      return `ConditionData.FlagSet(${csString(condition.id)}, ${scopeLiteral(condition.scope)})`;
    case 'state':
      return `ConditionData.InState(${entityRef(condition.ref)}, ${csString(condition.is)})`;
    case 'has':
      return `ConditionData.Has(${entityRef(condition.ref)}, ${csInt(condition.count)})`;
    case 'all':
      return `ConditionData.All(${operands.join(', ')})`;
    case 'any':
      return `ConditionData.Any(${operands.join(', ')})`;
    case 'not':
      return `ConditionData.Not(${operands[0] as string})`;
  }
}

export function effectLiteral(effect: Effect): string {
  switch (effect.kind) {
    case 'start':
      return `EffectData.Start(${entityRef(effect.ref)})`;
    case 'complete':
      return `EffectData.Complete(${entityRef(effect.ref)})`;
    case 'open':
      return `EffectData.Open(${entityRef(effect.ref)})`;
    case 'setFlag':
      return `EffectData.SetFlag(${csString(effect.id)}, ${scopeLiteral(effect.scope)}, ${csBool(effect.value)})`;
    case 'give':
      return `EffectData.Give(${entityRef(effect.ref)}, ${csInt(effect.count)})`;
    case 'take':
      return `EffectData.Take(${entityRef(effect.ref)}, ${csInt(effect.count)})`;
    case 'signal':
      return `EffectData.Signal(${csString(effect.type)}, ${csString(canonicalJson(effect.params))})`;
  }
}

export function extensionViews(extensions: Extensions): ExtensionView[] {
  return Object.entries(extensions)
    .sort(([left], [right]) => (left < right ? -1 : left > right ? 1 : 0))
    .map(([key, value]) => ({ keyLiteral: csString(key), jsonLiteral: csString(canonicalJson(value)) }));
}
