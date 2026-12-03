/**
 * Structural validation against the normative schema.
 *
 * Core validates against the published artifact from `@opendialog/schema`,
 * never against a reimplementation of it. If this file and the schema ever
 * disagree, the schema is right. Importing the schema is module resolution, not
 * filesystem access, so it does not breach core's purity.
 */

import { Ajv2020, type ErrorObject } from 'ajv/dist/2020.js';
import schema from '@opendialog/schema/0.1-draft' with { type: 'json' };
import { createDiagnostic, joinPointer, type Diagnostic, type DiagnosticCode } from './diagnostic.js';
import type { PositionIndex } from './parse.js';

const ajv = new Ajv2020({ allErrors: true, strict: false });
const validateAgainstSchema = ajv.compile(schema);

const SPEC_VERSION_POINTER = '/opendialog';

/** Errors Ajv reports underneath a `propertyNames` failure: the same problem, at a less useful place. */
const PROPERTY_NAME_CAUSE_KEYWORDS: ReadonlySet<string> = new Set(['pattern', 'not']);

/** A condition or an effect: an object holding exactly one key from a closed vocabulary. */
const SINGLE_KEY_OBJECT = /\/(when|not|effects\/\d+|all\/\d+|any\/\d+)$/;

export function checkAgainstSchema(value: unknown, positions: PositionIndex): Diagnostic[] {
  let valid: boolean;
  try {
    valid = validateAgainstSchema(value) as boolean;
  } catch (error) {
    // Ajv validates recursively through $ref, so a condition nested a few
    // thousand levels deep — all/any/not — runs it out of call stack. The
    // document may be well-formed; calling it invalid would be a lie and
    // throwing would breach core's contract. Same honest code as the parser.
    if (error instanceof RangeError) {
      return [
        createDiagnostic({
          code: 'ODS0007',
          message: 'Document is nested too deeply to process',
          pointer: '',
          hint: 'This is a limit of the validator, not a defect in the document',
        }),
      ];
    }
    throw error;
  }
  if (valid) return [];

  const errors = validateAgainstSchema.errors ?? [];
  return dropPropertyNameCauses(errors).map((error) => toDiagnostic(error, positions));
}

function dropPropertyNameCauses(errors: readonly ErrorObject[]): ErrorObject[] {
  const pathsWithPropertyNameFailure = new Set(
    errors.filter((error) => error.keyword === 'propertyNames').map((error) => error.instancePath),
  );

  return errors.filter((error) => {
    if (!PROPERTY_NAME_CAUSE_KEYWORDS.has(error.keyword)) return true;
    return !pathsWithPropertyNameFailure.has(error.instancePath);
  });
}

function toDiagnostic(error: ErrorObject, positions: PositionIndex): Diagnostic {
  const { code, pointer, message, hint } = classify(error);
  const loc = positions.locate(pointer) ?? positions.locate(error.instancePath);

  return createDiagnostic({
    code,
    message,
    pointer,
    ...(loc ? { loc } : {}),
    ...(hint ? { hint } : {}),
  });
}

interface Classification {
  readonly code: DiagnosticCode;
  readonly pointer: string;
  readonly message: string;
  readonly hint?: string;
}

function classify(error: ErrorObject): Classification {
  const params = error.params as Record<string, unknown>;
  const path = error.instancePath;

  if (error.keyword === 'additionalProperties') {
    const field = String(params['additionalProperty']);
    const vocabulary = SINGLE_KEY_OBJECT.test(path);
    return {
      code: 'ODS0002',
      pointer: joinPointer(path, field),
      message: vocabulary ? `Unknown ${kindOfVocabulary(path)} ${field}` : `Unrecognised field ${field}`,
      hint: vocabulary
        ? kindOfVocabulary(path) === 'effect'
          ? 'Effects are start, complete, open, setFlag, give, take and signal; signal carries anything else'
          : 'Conditions are hour, flag, state, has, all, any and not'
        : field.startsWith('x-')
          ? 'Extensions are permitted on the document root, a speaker, a dialog, a node, a line and a choice — not here'
          : `Check the spelling, or prefix it with 'x-' to carry it as a vendor extension`,
    };
  }

  if (error.keyword === 'maxProperties' && SINGLE_KEY_OBJECT.test(path)) {
    return {
      code: 'ODS0006',
      pointer: path,
      message: `A ${kindOfVocabulary(path)} has exactly one key`,
      hint:
        kindOfVocabulary(path) === 'effect'
          ? 'Split it into several effects; they apply in array order'
          : 'Combine conditions explicitly with all or any',
    };
  }

  if (error.keyword === 'false schema' && /\/nodes\/[^/]+\/(choices|next)$/.test(path)) {
    return {
      code: 'ODS0006',
      pointer: path,
      message: `A node with a branch cannot also have ${path.slice(path.lastIndexOf('/') + 1)}`,
      hint: 'branch is the only exit when present; its fallback is otherwise',
    };
  }

  if (error.keyword === 'required') {
    const field = String(params['missingProperty']);
    return {
      code: 'ODS0003',
      pointer: joinPointer(path, field),
      message: `Required field ${field} is missing`,
    };
  }

  if (error.keyword === 'const' && path === SPEC_VERSION_POINTER) {
    return {
      code: 'ODS0004',
      pointer: SPEC_VERSION_POINTER,
      message: `Unsupported specification version — this implementation understands ${String(params['allowedValue'])}`,
      hint: 'A validator that does not implement the declared version must reject the document rather than guess',
    };
  }

  if (error.keyword === 'propertyNames') {
    const name = String(params['propertyName']);
    return {
      code: 'ODS0005',
      pointer: joinPointer(path, name),
      message: `Identifier ${name} is not valid`,
      hint: `Identifiers are kebab-case and may not begin with 'x-', which is reserved for extensions`,
    };
  }

  if (error.keyword === 'pattern' && /\/(ref|start|complete|open|character)$/.test(path)) {
    return {
      code: 'ODS0006',
      pointer: path,
      message: 'Not a valid reference',
      hint: "A colon makes it qualified: 'kind:id' with a kebab-case kind and id-path, or 'x-vendor-kind:anything'. Host ids with a colon must be written as vendor kinds",
    };
  }

  return {
    code: 'ODS0006',
    pointer: path,
    message: error.message ?? 'Value does not satisfy the schema',
  };
}

function kindOfVocabulary(path: string): 'condition' | 'effect' {
  return /\/effects\/\d+$/.test(path) ? 'effect' : 'condition';
}
