/**
 * Diagnostics, and the catalogue of every code this implementation can emit.
 *
 * Codes are a flat sequence carrying no encoded meaning, and they are PERMANENT
 * (ADR-0001, after OpenQuestSpec ADR-0015). A code is never reused, never
 * renumbered, and never repurposed. Classification lives in `layer`.
 *
 * Codes are an implementation concern, NOT part of the specification. A
 * third-party validator emits its own; conformance is defined by the corpus
 * outcome and the `rule` field, never by matching these.
 */

/**
 * `syntax`   — the input is not well-formed JSON. No corpus coverage is possible.
 * `schema`   — detectable by a stock JSON Schema validator.
 * `semantic` — not expressible in JSON Schema: the document passes schema
 *              validation and is invalid anyway (SEM-1 to SEM-8, closed runs).
 */
export type DiagnosticLayer = 'syntax' | 'schema' | 'semantic';

export type DiagnosticSeverity = 'error' | 'warning';

export interface SourceLocation {
  /** 1-based. */
  readonly line: number;
  /** 1-based. */
  readonly column: number;
  readonly file?: string;
}

export interface Diagnostic {
  readonly severity: DiagnosticSeverity;
  readonly layer: DiagnosticLayer;
  readonly code: DiagnosticCode;
  /** Human-readable, no trailing period. */
  readonly message: string;
  /** RFC 6901 JSON Pointer. Always present. */
  readonly pointer: string;
  /** Present whenever the document came from text rather than a plain object. */
  readonly loc?: SourceLocation;
  readonly hint?: string;
}

/** The code ledger, kept as code so minting a code without recording it is a type error. */
export const DIAGNOSTIC_CATALOGUE = {
  ODS0001: { layer: 'syntax', summary: 'Document is not well-formed JSON' },
  ODS0002: { layer: 'schema', summary: 'Unrecognised field' },
  ODS0003: { layer: 'schema', summary: 'Required field is missing' },
  ODS0004: { layer: 'schema', summary: 'Unsupported specification version' },
  ODS0005: { layer: 'schema', summary: 'Identifier is not valid' },
  ODS0006: { layer: 'schema', summary: 'Value does not satisfy the schema' },
  ODS0007: { layer: 'syntax', summary: 'Document is nested too deeply to process' },
  ODS0008: { layer: 'semantic', summary: 'A node reference names no node of its dialog (SEM-1)' },
  ODS0009: { layer: 'semantic', summary: 'A speaker reference names no speaker in the catalogue (SEM-2)' },
  ODS0010: { layer: 'semantic', summary: 'A line or an everyday dialog has no speaker (SEM-3)' },
  ODS0011: { layer: 'semantic', summary: 'An hour window is empty (SEM-4)' },
  ODS0012: { layer: 'semantic', summary: 'A line or choice id is used twice in a dialog (SEM-5)' },
  ODS0013: { layer: 'semantic', summary: 'Nodes that never wait for the player form a cycle (SEM-6)' },
  ODS0014: { layer: 'semantic', summary: 'A reference to a speaker, dialog or dialog node does not resolve (SEM-7)' },
  ODS0015: { layer: 'semantic', summary: 'An id is defined twice in the catalogue (SEM-8)' },
  ODS0016: { layer: 'semantic', summary: 'A reference this tool cannot check, in a closed run' },
} as const satisfies Record<string, { layer: DiagnosticLayer; summary: string }>;

export type DiagnosticCode = keyof typeof DIAGNOSTIC_CATALOGUE;

interface DiagnosticInput {
  readonly code: DiagnosticCode;
  readonly message: string;
  readonly pointer: string;
  readonly loc?: SourceLocation | undefined;
  readonly hint?: string | undefined;
}

/** Builds a diagnostic, taking `layer` from the catalogue so the two can never disagree. */
export function createDiagnostic(input: DiagnosticInput): Diagnostic {
  return {
    severity: 'error',
    layer: DIAGNOSTIC_CATALOGUE[input.code].layer,
    code: input.code,
    message: input.message,
    pointer: input.pointer,
    ...(input.loc ? { loc: input.loc } : {}),
    ...(input.hint ? { hint: input.hint } : {}),
  };
}

const POINTER_ESCAPE_TILDE = /~/g;
const POINTER_ESCAPE_SLASH = /\//g;

/** Escapes a single JSON Pointer reference token per RFC 6901. */
export function escapePointerToken(token: string): string {
  return token.replace(POINTER_ESCAPE_TILDE, '~0').replace(POINTER_ESCAPE_SLASH, '~1');
}

export function joinPointer(base: string, ...tokens: readonly (string | number)[]): string {
  const suffix = tokens.map((token) => escapePointerToken(String(token))).join('/');
  return suffix.length === 0 ? base : `${base}/${suffix}`;
}
