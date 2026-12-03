// Exercises the C# emitted for test/dotnet/harness.dialog.json: the catalogue, the everyday pick,
// conditions, effects in order, choices and their fallback, both branch selections, the loop guard,
// Stop, and that stepping allocates nothing. Run by src/unity/dotnet.test.ts; exits non-zero on the
// first failed check and prints which one.
//
// This is the only place the emitted runner is RUN rather than read. Golden files prove the output
// did not change; this proves what it does.

using System;
using System.Collections.Generic;
using OpenDialog.Generated;

internal sealed class FakeWorld : IDialogWorld
{
    public double Hour = 12d;
    public readonly HashSet<string> Flags = new HashSet<string>();
    public readonly HashSet<string> States = new HashSet<string>();
    public readonly Dictionary<string, int> Counts = new Dictionary<string, int>();
    public int NextRandom;
    public int LastRandomCount;

    public double HourOfDay => Hour;

    public bool IsFlagSet(string flag, DialogFlagScope scope) => Flags.Contains(scope + ":" + flag);

    public bool IsInState(EntityRef entity, string state) => States.Contains(entity + "=" + state);

    public int CountOf(EntityRef entity) => Counts.TryGetValue(entity.ToString(), out var count) ? count : 0;

    public int Random(int count)
    {
        LastRandomCount = count;
        return NextRandom;
    }
}

internal sealed class RecordingEffects : IDialogEffects
{
    public readonly List<string> Calls = new List<string>();

    public void Start(EntityRef entity) => Calls.Add("start " + entity);

    public void Complete(EntityRef entity) => Calls.Add("complete " + entity);

    public void Open(EntityRef entity) => Calls.Add("open " + entity);

    public void SetFlag(string flag, DialogFlagScope scope, bool value) => Calls.Add("setFlag " + scope + ":" + flag + "=" + value);

    public void Give(EntityRef entity, int count) => Calls.Add("give " + entity + " x" + count);

    public void Take(EntityRef entity, int count) => Calls.Add("take " + entity + " x" + count);

    public void Signal(string type, string paramsJson) => Calls.Add("signal " + type + " " + paramsJson);
}

internal sealed class CountingEffects : IDialogEffects
{
    public int Count;

    public void Start(EntityRef entity) => Count++;

    public void Complete(EntityRef entity) => Count++;

    public void Open(EntityRef entity) => Count++;

    public void SetFlag(string flag, DialogFlagScope scope, bool value) => Count++;

    public void Give(EntityRef entity, int count) => Count++;

    public void Take(EntityRef entity, int count) => Count++;

    public void Signal(string type, string paramsJson) => Count++;
}

internal sealed class QuietWorld : IDialogWorld
{
    public double HourOfDay => 8d;

    public bool IsFlagSet(string flag, DialogFlagScope scope) => false;

    public bool IsInState(EntityRef entity, string state) => false;

    public int CountOf(EntityRef entity) => 0;

    public int Random(int count) => 0;
}

internal static class Harness
{
    private static int _checks;

    private static int Main()
    {
        try
        {
            Catalog();
            Windows();
            EverydayPick();
            ScriptedDialogWithChoices();
            ChoiceEffectsAndNextNode();
            ChoiceFallbackWhenAllGated();
            BranchFirstAndEmpty();
            LoopGuard();
            NodeWithoutLinesOrExitEnds();
            StopAndRejectedCalls();
            ChangedEvent();
            StepsAllocateNothing();
        }
        catch (Exception exception)
        {
            Console.Error.WriteLine("FAIL: " + exception.Message);
            return 1;
        }

        Console.WriteLine("OK " + _checks + " checks");
        return 0;
    }

    private static void Check(bool condition, string what)
    {
        _checks++;
        if (!condition) throw new Exception(what);
    }

    private static void Equal<T>(T expected, T actual, string what)
    {
        Check(EqualityComparer<T>.Default.Equals(expected, actual), what + ": expected " + expected + ", got " + actual);
    }

    private static void Calls(RecordingEffects effects, string what, params string[] expected)
    {
        Equal(string.Join(" | ", expected), string.Join(" | ", effects.Calls), what);
        effects.Calls.Clear();
    }

    private static void Catalog()
    {
        Equal("0.1-draft", DialogCatalog.SpecVersion, "spec version");
        Equal("en", DialogCatalog.Language, "language");
        Equal("Harness", DialogCatalog.DocumentTitle, "title");
        Equal(4, DialogCatalog.All.Count, "dialog count");
        Equal(HeskAfterWellDialog.Id, DialogCatalog.All[0].Id, "dialogs sorted by id");
        Equal(WellspringDialog.Id, DialogCatalog.All[3].Id, "last dialog");
        Check(ReferenceEquals(WellspringDialog.Data, DialogCatalog.Find("wellspring")), "Find");
        Check(DialogCatalog.Find("nope") == null, "Find unknown");
        Check(DialogCatalog.Find("a") == null && DialogCatalog.Find("zzz") == null, "Find out of range");
        Equal("{\"a\":[1,2],\"b\":2}", DialogCatalog.Extensions[0].Json, "document extension, canonical");
        Equal(2, DialogSpeakers.All.Count, "speaker count");
        var hesk = DialogCatalog.FindSpeaker(DialogSpeakers.HeskSpeaker);
        Equal("Hesk", hesk.Name, "speaker name");
        Equal("Well Keeper", hesk.Title, "speaker title");
        Equal(new EntityRef("x-arcanus-npc", "zone2hesk"), hesk.Character.Value, "speaker character");
        Equal("x-arcanus-npc:zone2hesk", hesk.Character.Value.ToString(), "EntityRef.ToString");
        Check(DialogCatalog.FindSpeaker("player").Character == null, "no character");
        Equal("x-portrait", hesk.Extensions[0].Key, "speaker extension");
        Equal(9, WellspringDialog.Data.Nodes.Count, "node count");
        Equal(WellspringDialog.EmptyBranchNode, WellspringDialog.Data.Nodes[0].Id, "nodes sorted by id");
        Check(WellspringDialog.Data.FindNode("missing") == null, "FindNode unknown");
    }

    private static void Windows()
    {
        Check(DialogRunner.InWindow(6, 12, 6), "window includes from");
        Check(!DialogRunner.InWindow(6, 12, 12), "window excludes to");
        Check(DialogRunner.InWindow(22, 6, 23.5), "wrapping window before midnight");
        Check(DialogRunner.InWindow(22, 6, 0), "wrapping window at midnight");
        Check(!DialogRunner.InWindow(22, 6, 6), "wrapping window excludes to");
        Check(DialogRunner.InWindow(0, 24, 23.99), "whole day");
        Check(!DialogRunner.InWindow(6, 6, 6), "empty window never holds");
    }

    private static void EverydayPick()
    {
        var world = new FakeWorld { Hour = 8 };
        var runner = new DialogRunner(world, new RecordingEffects());

        Equal(HeskEverydayDialog.Id, runner.FindEveryday(DialogSpeakers.HeskSpeaker).Id, "everyday before the quest");
        Check(runner.FindEveryday("player") == null, "no everyday dialog for the player");
        Check(!runner.StartEveryday("player"), "StartEveryday with none");
        Equal(DialogStepKind.None, runner.Step, "nothing started");

        world.NextRandom = 0;
        Check(runner.StartEveryday(DialogSpeakers.HeskSpeaker), "StartEveryday");
        Equal(2, world.LastRandomCount, "random over the cases that hold: morning and anytime");
        Equal("Morning.", runner.Line.Text, "random pick 0");
        Equal("happy", runner.Line.Emotion, "emotion");

        world.NextRandom = 1;
        runner.StartEveryday(DialogSpeakers.HeskSpeaker);
        Equal("Hello.", runner.Line.Text, "random pick 1");

        world.Hour = 23;
        world.NextRandom = 0;
        runner.StartEveryday(DialogSpeakers.HeskSpeaker);
        Equal("Late, isn't it?", runner.Line.Text, "wrapping hour window");

        world.NextRandom = 7;
        runner.StartEveryday(DialogSpeakers.HeskSpeaker);
        Equal("Late, isn't it?", runner.Line.Text, "a host random out of range falls back to the first case");

        world.States.Add("quest:wellspring=completed");
        Equal(HeskAfterWellDialog.Id, runner.FindEveryday(DialogSpeakers.HeskSpeaker).Id, "higher priority wins when its condition holds");
        world.Flags.Add("World:never");
        Equal(HeskAfterWellDialog.Id, runner.FindEveryday(DialogSpeakers.HeskSpeaker).Id, "a priority tie goes to the lowest id");
    }

    private static void ScriptedDialogWithChoices()
    {
        var world = new FakeWorld();
        var effects = new RecordingEffects();
        var runner = new DialogRunner(world, effects);

        Check(runner.Start(WellspringDialog.Id), "Start");
        Calls(effects, "node effects on entry, in order", "setFlag World:met-hesk=True", "start quest:wellspring");
        Equal(DialogStepKind.Line, runner.Step, "first line");
        Equal("wellspring/intro-1", runner.Line.Key, "explicit line key");
        Equal("Hesk", runner.Speaker.Name, "line speaker from the dialog");
        Equal("sad", runner.Line.Emotion, "line emotion");

        Check(runner.Continue(), "Continue");
        Equal("Only with the key.", runner.Line.Text, "a line whose condition holds");
        Equal("wellspring/intro/1", runner.Line.Key, "derived line key");

        runner.Continue();
        Equal("player", runner.Line.Speaker, "a line's own speaker");
        Equal("You", runner.Speaker.Name, "player speaker");

        runner.Continue();
        Equal(DialogStepKind.Choices, runner.Step, "choices after the last line");
        Check(runner.Line == null, "no line while choices are offered");
        Equal(1, runner.Choices.Count, "only choices whose condition holds");
        Equal("wellspring/bye", runner.Choices[0].Key, "choice key");
        Check(!runner.Continue(), "Continue is refused while choices are offered");
        Check(!runner.Choose(1), "Choose out of range");

        Check(runner.Choose(0), "Choose");
        Equal(DialogStepKind.Ended, runner.Step, "a choice without next ends the dialog");
        Equal(DialogEndReason.Finished, runner.EndReason, "finished");
        Equal(0, runner.Choices.Count, "choices cleared on end");
        Calls(effects, "no effects on a choice without any");
    }

    private static void ChoiceEffectsAndNextNode()
    {
        var world = new FakeWorld();
        world.Counts["item:sluice-key"] = 1;
        world.Flags.Add("Player:shop-open");
        var effects = new RecordingEffects();
        var runner = new DialogRunner(world, effects);

        runner.Start(WellspringDialog.Id);
        effects.Calls.Clear();
        runner.Continue();
        Equal("I'll help.", runner.Line.Text, "a line whose condition fails is skipped");
        runner.Continue();
        Equal(3, runner.Choices.Count, "every choice holds");
        Equal("wellspring/intro/c0", runner.Choices[0].Key, "derived choice key");

        runner.Choose(0);
        Calls(effects, "choice effects in order, then the next node's",
            "take item:sluice-key x1",
            "complete quest-objective:wellspring/return-key",
            "give currency:magic-crystal x50",
            "signal play-cutscene {\"a\":\"well\",\"z\":1}");
        Equal("Thank you!", runner.Line.Text, "next node's line");
        Equal(WellspringDialog.ThanksNode, runner.Node.Id, "current node");

        runner.Continue();
        Equal(DialogEndReason.Finished, runner.EndReason, "a node without exit ends the dialog");

        runner.Start(WellspringDialog.Id);
        runner.Continue();
        runner.Continue();
        effects.Calls.Clear();
        runner.Choose(1);
        Calls(effects, "open a service", "open x-arcanus-service:well");
        Equal(DialogStepKind.Ended, runner.Step, "ended after the shop choice");
    }

    private static void ChoiceFallbackWhenAllGated()
    {
        var runner = new DialogRunner(new FakeWorld(), new RecordingEffects());
        runner.Start(WellspringDialog.Id, WellspringDialog.GatedChoicesNode);
        Equal("Well?", runner.Line.Text, "start at a named node");
        runner.Continue();
        Equal(DialogStepKind.Line, runner.Step, "no choice holds: the node's next is entered");
        Equal("...", runner.Line.Text, "fallback node");
    }

    private static void BranchFirstAndEmpty()
    {
        var world = new FakeWorld();
        var runner = new DialogRunner(world, new RecordingEffects());
        runner.Start(WellspringDialog.Id, WellspringDialog.FirstNode);
        Equal("...", runner.Line.Text, "first takes the first case that holds, in array order");
        Equal(0, world.LastRandomCount, "first never asks for a random number");

        runner.Start(WellspringDialog.Id, WellspringDialog.EmptyBranchNode);
        Equal(DialogStepKind.Ended, runner.Step, "no case holds and no otherwise: the dialog ends");
        Equal(DialogEndReason.Finished, runner.EndReason, "finished");
    }

    private static void LoopGuard()
    {
        var runner = new DialogRunner(new FakeWorld(), new RecordingEffects());
        Check(runner.Start(WellspringDialog.Id, WellspringDialog.LoopANode), "Start in a loop");
        Equal(DialogStepKind.Ended, runner.Step, "a loop whose lines are all skipped ends");
        Equal(DialogEndReason.LoopGuard, runner.EndReason, "by the loop guard");
    }

    private static void NodeWithoutLinesOrExitEnds()
    {
        var effects = new RecordingEffects();
        var runner = new DialogRunner(new FakeWorld(), effects);
        runner.Start(WellspringDialog.Id, WellspringDialog.EndNowNode);
        Calls(effects, "effects of a node without lines", "setFlag World:met-hesk=False");
        Equal(DialogEndReason.Finished, runner.EndReason, "ends at once");
    }

    private static void StopAndRejectedCalls()
    {
        var runner = new DialogRunner(new FakeWorld(), new RecordingEffects());
        Check(!runner.Start("nope"), "unknown dialog");
        Check(!runner.Start(WellspringDialog.Id, "nope"), "unknown node");
        Equal(DialogStepKind.None, runner.Step, "nothing changes on a refused start");
        Check(!runner.Continue(), "Continue before a start");

        runner.Start(WellspringDialog.Id);
        Check(runner.IsActive, "active");
        runner.Stop();
        Equal(DialogStepKind.Ended, runner.Step, "stopped");
        Equal(DialogEndReason.Stopped, runner.EndReason, "reason stopped");
        Check(runner.Line == null && !runner.IsActive, "nothing current after stop");
        Check(!runner.Continue(), "Continue after stop");
    }

    private static void ChangedEvent()
    {
        var runner = new DialogRunner(new FakeWorld(), new RecordingEffects());
        var steps = new List<DialogStepKind>();
        runner.Changed += r => steps.Add(r.Step);
        runner.Start(WellspringDialog.Id);
        runner.Continue();
        runner.Continue();
        runner.Continue();
        runner.Choose(0);
        Equal("Line,Line,Line,Choices,Ended", string.Join(",", steps), "Changed after every step, with the new state");

        // A handler may call back in: auto-continue every line.
        var reentrant = new DialogRunner(new FakeWorld(), new RecordingEffects());
        reentrant.Changed += r => { if (r.Step == DialogStepKind.Line) r.Continue(); };
        reentrant.Start(WellspringDialog.Id);
        Equal(DialogStepKind.Choices, reentrant.Step, "re-entrant Continue reaches the choices");
    }

    private static void StepsAllocateNothing()
    {
        var effects = new CountingEffects();
        var runner = new DialogRunner(new QuietWorld(), effects);
        // Warm up: JIT, static initialisers, list capacity.
        for (var i = 0; i < 3; i++) RunThrough(runner);

        var before = GC.GetAllocatedBytesForCurrentThread();
        for (var i = 0; i < 100; i++) RunThrough(runner);
        var allocated = GC.GetAllocatedBytesForCurrentThread() - before;
        Equal(0L, allocated, "bytes allocated by 100 conversations");
        Check(effects.Count > 0, "effects were applied");
    }

    private static void RunThrough(DialogRunner runner)
    {
        runner.StartEveryday(DialogSpeakers.HeskSpeaker);
        while (runner.Step == DialogStepKind.Line) runner.Continue();
        runner.Start(WellspringDialog.Id);
        while (runner.Step == DialogStepKind.Line) runner.Continue();
        runner.Choose(0);
    }
}
