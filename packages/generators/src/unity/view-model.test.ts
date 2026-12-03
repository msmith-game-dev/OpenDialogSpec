import type { Condition, Reference } from '@opendialog/core';
import { describe, expect, it } from 'vitest';
import { conditionLiteral, effectLiteral, entityRef } from './view-model.js';

const ref = (raw: string): Reference => {
  const colon = raw.indexOf(':');
  return colon === -1
    ? { raw, form: 'opaque', kind: null, id: raw }
    : { raw, form: 'foreign', kind: raw.slice(0, colon), id: raw.slice(colon + 1) };
};

describe('conditionLiteral', () => {
  it('is null when there is no condition', () => {
    expect(conditionLiteral(undefined)).toBe('null');
  });

  it('spells every leaf', () => {
    expect(conditionLiteral({ kind: 'hour', from: 22, to: 4.5 })).toBe('ConditionData.Hour(22d, 4.5d)');
    expect(conditionLiteral({ kind: 'flag', id: 'met "x"', scope: 'player' })).toBe('ConditionData.FlagSet("met \\"x\\"", DialogFlagScope.Player)');
    expect(conditionLiteral({ kind: 'state', ref: ref('quest:w'), is: 'active' })).toBe('ConditionData.InState(new EntityRef("quest", "w"), "active")');
    expect(conditionLiteral({ kind: 'has', ref: ref('k'), count: 3 })).toBe('ConditionData.Has(new EntityRef(null, "k"), 3)');
  });

  it('nests composites in order', () => {
    const condition: Condition = {
      kind: 'all',
      conditions: [
        { kind: 'not', condition: { kind: 'flag', id: 'a', scope: 'world' } },
        { kind: 'any', conditions: [{ kind: 'hour', from: 1, to: 2 }, { kind: 'flag', id: 'b', scope: 'world' }] },
      ],
    };
    expect(conditionLiteral(condition)).toBe(
      'ConditionData.All(ConditionData.Not(ConditionData.FlagSet("a", DialogFlagScope.World)), ' +
        'ConditionData.Any(ConditionData.Hour(1d, 2d), ConditionData.FlagSet("b", DialogFlagScope.World)))',
    );
  });

  it('builds a deep tree without recursion', () => {
    let condition: Condition = { kind: 'flag', id: 'x', scope: 'world' };
    for (let i = 0; i < 50_000; i += 1) condition = { kind: 'not', condition };
    expect(conditionLiteral(condition).startsWith('ConditionData.Not(ConditionData.Not(')).toBe(true);
  });
});

describe('effectLiteral', () => {
  it('spells every effect', () => {
    expect(effectLiteral({ kind: 'start', ref: ref('quest:w') })).toBe('EffectData.Start(new EntityRef("quest", "w"))');
    expect(effectLiteral({ kind: 'setFlag', id: 'f', scope: 'world', value: false })).toBe('EffectData.SetFlag("f", DialogFlagScope.World, false)');
    expect(effectLiteral({ kind: 'take', ref: ref('item:k'), count: 2 })).toBe('EffectData.Take(new EntityRef("item", "k"), 2)');
    expect(effectLiteral({ kind: 'signal', type: 'shake', params: { b: 1, a: [2] } })).toBe('EffectData.Signal("shake", "{\\"a\\":[2],\\"b\\":1}")');
  });
});

describe('entityRef', () => {
  it('escapes ids that a vendor kind leaves opaque', () => {
    expect(entityRef({ raw: 'x-a-rune:Forge "1"', form: 'vendor', kind: 'x-a-rune', id: 'Forge "1"' })).toBe(
      'new EntityRef("x-a-rune", "Forge \\"1\\"")',
    );
  });
});
