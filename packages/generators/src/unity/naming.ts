/**
 * Authored ids → C# identifiers.
 *
 * The conversion is INJECTIVE by construction (OpenQuestSpec's rule, reused):
 * an id is `^[a-z0-9]+(-[a-z0-9]+)*$`; a segment starting with a letter has it
 * upper-cased, a segment starting with a digit gets a `_` prefix. Each
 * upper-case letter or `_` marks exactly one segment boundary, so the id can be
 * read back and two ids never meet. No result is a C# keyword: keywords are
 * lowercase, every result starts with an upper-case letter or `_`.
 *
 * Suffixes keep the three families of generated names apart from each other
 * and from the runtime types: dialog classes end in `Dialog` (no runtime type
 * does), node constants in `Node`, speaker constants in `Speaker`.
 */

export function pascalFromId(id: string): string {
  return id
    .split('-')
    .map((segment) => (/^[0-9]/.test(segment) ? `_${segment}` : segment.charAt(0).toUpperCase() + segment.slice(1)))
    .join('');
}

/** `hesk-everyday` → `HeskEverydayDialog`. */
export function dialogClassName(dialogId: string): string {
  return `${pascalFromId(dialogId)}Dialog`;
}

/** `greet` → `GreetNode`, a constant on its dialog's class, clear of `Id` and `Data`. */
export function nodeConstName(nodeId: string): string {
  return `${pascalFromId(nodeId)}Node`;
}

/** `zone1brooke` → `Zone1brookeSpeaker`, a constant on `DialogSpeakers`, clear of `All` and `Find`. */
export function speakerConstName(speakerId: string): string {
  return `${pascalFromId(speakerId)}Speaker`;
}

export const DEFAULT_UNITY_NAMESPACE = 'OpenDialog.Generated';

const IDENTIFIER = /^[A-Za-z_][A-Za-z0-9_]*$/;

/** Reserved C# keywords. Contextual keywords are legal identifiers and are not listed. */
const CSHARP_KEYWORDS = new Set([
  'abstract', 'as', 'base', 'bool', 'break', 'byte', 'case', 'catch', 'char', 'checked', 'class',
  'const', 'continue', 'decimal', 'default', 'delegate', 'do', 'double', 'else', 'enum', 'event',
  'explicit', 'extern', 'false', 'finally', 'fixed', 'float', 'for', 'foreach', 'goto', 'if',
  'implicit', 'in', 'int', 'interface', 'internal', 'is', 'lock', 'long', 'namespace', 'new', 'null',
  'object', 'operator', 'out', 'override', 'params', 'private', 'protected', 'public', 'readonly',
  'ref', 'return', 'sbyte', 'sealed', 'short', 'sizeof', 'stackalloc', 'static', 'string', 'struct',
  'switch', 'this', 'throw', 'true', 'try', 'typeof', 'uint', 'ulong', 'unchecked', 'unsafe',
  'ushort', 'using', 'virtual', 'void', 'volatile', 'while',
]);

/** A dotted C# namespace: identifier segments, none of them a keyword. ASCII only. */
export function isValidNamespace(namespace: string): boolean {
  const segments = namespace.split('.');
  return segments.every((segment) => IDENTIFIER.test(segment) && !CSHARP_KEYWORDS.has(segment));
}
