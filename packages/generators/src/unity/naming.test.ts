import { describe, expect, it } from 'vitest';
import { dialogClassName, isValidNamespace, nodeConstName, pascalFromId, speakerConstName } from './naming.js';

describe('pascalFromId', () => {
  it.each([
    ['hesk-everyday', 'HeskEveryday'],
    ['zone1brooke', 'Zone1brooke'],
    ['act-2', 'Act_2'],
    ['2-act', '_2Act'],
    ['a1', 'A1'],
    ['a-1', 'A_1'],
  ])('%s → %s', (id, name) => {
    expect(pascalFromId(id)).toBe(name);
  });

  it('is injective where naive PascalCase is not', () => {
    expect(pascalFromId('a-1')).not.toBe(pascalFromId('a1'));
  });
});

describe('suffixes keep generated families apart', () => {
  it('names dialogs, nodes and speakers', () => {
    expect(dialogClassName('hesk-everyday')).toBe('HeskEverydayDialog');
    expect(nodeConstName('greet')).toBe('GreetNode');
    expect(speakerConstName('zone1brooke')).toBe('Zone1brookeSpeaker');
  });

  it('never collides with a class member or a runtime type', () => {
    expect(nodeConstName('id')).toBe('IdNode');
    expect(nodeConstName('data')).toBe('DataNode');
    expect(speakerConstName('all')).toBe('AllSpeaker');
    expect(dialogClassName('catalog')).toBe('CatalogDialog');
  });
});

describe('isValidNamespace', () => {
  it.each(['OpenDialog.Generated', 'Arcanus.Dialog.Generated', '_x.Y1'])('accepts %s', (ns) => {
    expect(isValidNamespace(ns)).toBe(true);
  });

  it.each(['', 'a b', 'a..b', '1a', 'class', 'A.namespace', 'Über'])('rejects %s', (ns) => {
    expect(isValidNamespace(ns)).toBe(false);
  });
});
