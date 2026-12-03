/**
 * The Unity target: a validated DialogDocument → self-contained C# (ADR-0001,
 * after OpenQuestSpec ADR-0008). Output depends on the C# base library only —
 * no runtime package, no `UnityEngine` — so it compiles in any Unity project
 * from 2021.2 (C# 9) and runs outside an editor in tests.
 *
 *   DialogCatalog.cs          document info, x- metadata, every dialog, lookups
 *   DialogData.cs             the immutable data types, EntityRef
 *   DialogRunner.cs           the execution model (SPECIFICATION.md)
 *   DialogSpeakers.cs         the cast: typed id constants and data
 *   DialogWorld.cs            IDialogWorld / IDialogEffects, implemented by the game
 *   Dialogs/<Id>Dialog.cs     one per dialog: typed id constants and its data
 */

import type { DialogDocument } from '@opendialog/core';
import { finalizeFiles, type EmittedFile } from '../emitted-file.js';
import { loadTemplates, type TemplateSet } from '../templates.js';
import { GENERATOR_VERSION } from '../version.js';
import { DEFAULT_UNITY_NAMESPACE, isValidNamespace } from './naming.js';
import {
  catalogView,
  dialogView,
  speakerView,
  type CatalogFileView,
  type DialogFileView,
  type FileView,
  type SpeakersFileView,
} from './view-model.js';

export interface UnityOptions {
  /** C# namespace for every emitted type. Default `OpenDialog.Generated`. */
  readonly namespace?: string;
}

const PARTIALS = ['header.cs', 'extension.cs'] as const;
const TEMPLATES = [
  'DialogCatalog.cs',
  'DialogData.cs',
  'DialogRunner.cs',
  'DialogSpeakers.cs',
  'DialogWorld.cs',
  'dialog.cs',
] as const;

let templates: TemplateSet | undefined;

export function generateUnity(document: DialogDocument, options: UnityOptions = {}): EmittedFile[] {
  const namespace = options.namespace ?? DEFAULT_UNITY_NAMESPACE;
  // A caller error, not a document error: the CLI checks with isValidNamespace first.
  if (!isValidNamespace(namespace)) throw new Error(`Not a valid C# namespace: '${namespace}'`);

  templates ??= loadTemplates('unity', TEMPLATES, PARTIALS);
  const set = templates;

  const file: FileView = {
    header: { specVersion: document.specVersion, generatorVersion: GENERATOR_VERSION },
    namespace,
  };
  const catalog: CatalogFileView = { ...file, catalog: catalogView(document, GENERATOR_VERSION) };
  const speakers: SpeakersFileView = { ...file, speakers: document.speakers.map(speakerView) };

  const emitted: EmittedFile[] = [
    { path: 'DialogCatalog.cs', contents: set.render('DialogCatalog.cs', catalog) },
    { path: 'DialogData.cs', contents: set.render('DialogData.cs', file) },
    { path: 'DialogRunner.cs', contents: set.render('DialogRunner.cs', file) },
    { path: 'DialogSpeakers.cs', contents: set.render('DialogSpeakers.cs', speakers) },
    { path: 'DialogWorld.cs', contents: set.render('DialogWorld.cs', file) },
    ...document.dialogs.map((dialog) => {
      const view: DialogFileView = { ...file, dialog: dialogView(dialog) };
      return { path: `Dialogs/${view.dialog.className}.cs`, contents: set.render('dialog.cs', view) };
    }),
  ];

  return finalizeFiles(emitted);
}
