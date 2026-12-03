# @opendialog/generators

Turns a validated OpenDialogSpec document into engine source code. One package, one version, every
engine. Generators return `{ path, contents }[]` and never write files — the CLI does.

```bash
opendialog generate unity dialog/main.json --out Assets/Dialog/Generated --namespace MyGame.Dialog
```

```ts
import { parseAndValidate } from '@opendialog/core';
import { generate } from '@opendialog/generators';

const result = parseAndValidate(text);
if (result.ok) {
  for (const file of generate('unity', result.document, { namespace: 'MyGame.Dialog' })) {
    // file.path is relative and '/'-separated; file.contents ends in '\n'
  }
}
```

## Targets

### `unity`

Self-contained C#: no runtime package and **no `UnityEngine` reference** — only the C# base library.
Compiles from **Unity 2021.2** (C# 9).

| File | What it holds |
|---|---|
| `Dialogs/<Id>Dialog.cs` | One static class per dialog: `Id`, a `<Id>Node` constant per node, and `Data`, the dialog as authored |
| `DialogSpeakers.cs` | A `<Id>Speaker` constant per speaker, `All`, `Find` |
| `DialogCatalog.cs` | `All` dialogs (sorted by id), `Find`, `FindSpeaker`, document info, `Language`, document-level `x-` extensions, `SpecVersion`, `GeneratorVersion` |
| `DialogData.cs` | Immutable data: `DialogData`, `NodeData`, `LineData`, `ChoiceData`, `BranchCaseData`, `ConditionData`, `EffectData`, `SpeakerData`, `EntityRef`, `DialogExtension`, enums |
| `DialogWorld.cs` | `IDialogWorld` and `IDialogEffects` — the two interfaces the game implements |
| `DialogRunner.cs` | The execution model of `SPECIFICATION.md`: `StartEveryday`, `Start(dialog[, node])`, `Continue`, `Choose`, `Stop`, `Changed` |

**Names.** `hesk-everyday` → `HeskEverydayDialog`; node `greet` → `HeskEverydayDialog.GreetNode`;
speaker `zone1brooke` → `DialogSpeakers.Zone1brookeSpeaker`. A digit-led segment gets a `_`
(`act-2` → `Act_2`). The conversion is injective, and the suffixes keep dialogs, nodes, speakers and
runtime types apart.

**Running a dialog.** The game implements the two interfaces and drives the runner:

```csharp
var runner = new DialogRunner(world, effects);   // IDialogWorld, IDialogEffects
runner.Changed += r =>
{
    if (r.Step == DialogStepKind.Line) ShowLine(r.Speaker, r.Line.Text, r.Line.Emotion, r.Line.Key);
    else if (r.Step == DialogStepKind.Choices) ShowChoices(r.Choices);
    else if (r.Step == DialogStepKind.Ended) Hide();
};
runner.StartEveryday(DialogSpeakers.HeskSpeaker);           // talking to an NPC
runner.Start(WellspringDialog.Id, WellspringDialog.ThanksNode); // a scripted entry point
runner.Continue();                                          // the player pressed continue
runner.Choose(0);                                           // the player picked the first offered choice
```

**Rules** (ADR-0007): the runner reads the game only through `IDialogWorld` and changes it only
through `IDialogEffects`; it holds **no saved state** and has no save format. State advances only when
the host calls in — no `Update`, no clock; randomness comes from `IDialogWorld.Random`. Stepping a
conversation allocates nothing (the dotnet harness measures it). `Changed` fires after the state it
reports has changed, and a handler may call back in. Not thread-safe and not networked.

**References** reach the game as `EntityRef(kind, id)` (OpenGameSpec ADR-0004 §6) —
`EntityRef("quest-objective", "wellspring/return-key")`, `EntityRef(null, "shop")` for an unqualified
value. `x-` extensions are emitted as `DialogExtension(key, canonicalJson)` and never interpreted;
`signal` params reach `IDialogEffects.Signal` as canonical JSON.

**Localization.** Every `LineData` and `ChoiceData` carries its stable `Key` (ADR-0005); look the
translation up by key and fall back to `Text`, written in `DialogCatalog.Language`.

**Known limits:** one document per run; files from earlier runs that are no longer generated are not
deleted; a namespace whose last segment equals a dialog class name will not compile.

## Tests

```bash
pnpm test                                       # unit, golden files, determinism, CLI
OPENDIALOG_UPDATE_GOLDEN=1 pnpm test            # rewrite golden files after a deliberate change — review the diff
OPENDIALOG_DOTNET=/path/to/dotnet pnpm test     # also compile emitted C# at C# 9 and run test/dotnet/Harness.cs
```

Golden output: `examples/generated/unity/` for the example, `golden/unity/harness/` for the harness
document, `golden/unity/corpus/` for every valid corpus case. Any .NET 6+ SDK works for
`OPENDIALOG_DOTNET`; Unity editors ship one under `Editor/Data/DotNetSdk/`.
