"use client";

import { useEffect, useRef, useState } from "react";
import { PreviewPlaybackButton } from "./preview-playback-button";

// Adapted from examples/demo_baseline.py on AgentDB's codex/baseline-demo branch.
const steps = [
  {
    title: "Record a workflow",
    command: 'app.ask("What is the weather in NYC?")',
    rows: [
      ["Answer", "It is sunny and 72 F."],
      ["Workflow ID", "w-…"],
      ["Status", "completed"],
    ],
  },
  {
    title: "Retrieve the trace",
    command: "app.get_run(workflow_id)",
    sqlCall: "app.get_run(workflow_id)",
    sql: "SELECT execution_id, kind, sequence, status\nFROM executions\nWHERE workflow_id = ?\nORDER BY sequence;",
    parameter: "NYC workflow ID",
    sqlDescription: "Lists the saved steps in order.",
    rows: [
      ["Trace", "agent → lookup_weather"],
      ["Tool output", "sunny, 72 F"],
    ],
  },
  {
    title: "Search stored messages",
    command: 'app.search("sunny")',
    sqlCall: 'app.search("sunny")',
    sql: "SELECT workflow_id, role, content, score\nFROM messages\nWHERE content MATCH ?\nORDER BY score DESC\nLIMIT 10;",
    parameter: '"sunny"',
    sqlDescription: "Finds matching messages by relevance.",
    rows: [
      ["Assistant message", "It is sunny and 72 F."],
      ["Workflow ID", "w-…"],
    ],
  },
  {
    title: "Inspect a tool failure",
    command: 'failed = app.ask("What is the weather in Boston?", fail_tool=True)\napp.get_run(failed["workflow_id"])',
    sqlCall: 'app.get_run(failed["workflow_id"])',
    sql: "SELECT tool_calls.tool_name, tool_calls.arguments,\n       tool_calls.output, tool_calls.status\nFROM executions\nJOIN tool_calls ON executions.execution_id = tool_calls.execution_id\nWHERE executions.workflow_id = ?;",
    parameter: "Boston workflow ID",
    sqlDescription: "Finds the tool call that failed.",
    rows: [
      ["Status", "failed"],
      ["Tool output", "weather lookup failed"],
    ],
  },
  {
    title: "Read the trace after reopening",
    command: "app.close()\nreopened = BaselineApp(volume)\nreopened.get_run(workflow_id)",
    sqlCall: "reopened.get_run(workflow_id)",
    sql: "SELECT workflow_id, status, outcome\nFROM workflows\nWHERE workflow_id = ?;",
    parameter: "NYC workflow ID",
    sqlDescription: "Reads the original run after reopening.",
    rows: [
      ["Workflow ID", "w-…"],
      ["Restored trace", "2 messages and 1 tool call"],
    ],
  },
];

export function AgentDBPreview() {
  const viewport = useRef<HTMLDivElement>(null);
  const playback = useRef({ index: 0, characters: 0 });
  const [frame, setFrame] = useState(playback.current);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    const panel = viewport.current;
    if (!panel || !playing) return;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    let timer: number | undefined;

    function schedule() {
      window.clearTimeout(timer);
      if (!visible || document.hidden || motion.matches) return;

      const { index, characters } = playback.current;
      const currentStep = steps[index];
      const commandLength = currentStep.command.length;
      const complete = characters >= commandLength + (currentStep.sql ? 2 : 1);
      const delay = complete ? (currentStep.sql ? 7400 : 4600)
        : characters > commandLength ? 650
        : characters === commandLength || characters === 0 ? 400
        : 22;

      timer = window.setTimeout(() => {
        playback.current = complete
          ? { index: (index + 1) % steps.length, characters: 0 }
          : { index, characters: characters + 1 };
        setFrame(playback.current);
        schedule();
      }, delay);
    }

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      schedule();
    });
    observer.observe(panel);
    motion.addEventListener("change", schedule);
    document.addEventListener("visibilitychange", schedule);

    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
      motion.removeEventListener("change", schedule);
      document.removeEventListener("visibilitychange", schedule);
    };
  }, [playing]);

  function nextStep() {
    setPlaying(false);
    const index = (frame.index + 1) % steps.length;
    const next = steps[index];
    playback.current = { index, characters: next.command.length + (next.sql ? 2 : 1) };
    setFrame(playback.current);
  }

  return (
    <figure className="mt-6">
      <figcaption className="mb-4 max-w-[62ch] text-sm leading-relaxed text-black/70">
        This replay of AgentDB’s Python demo uses simulated weather requests to show how it records,
        searches, and restores workflow traces.
      </figcaption>
      <div ref={viewport} className="overflow-hidden rounded-xl bg-[#191b27] font-mono text-xs text-[#eef0f8] sm:text-sm">
        <div className="flex flex-wrap items-center justify-between gap-x-3 border-b border-white/15 px-4 py-2.5 sm:px-5">
          <span className="font-semibold text-[#c8c9f1]">AgentDB baseline demo</span>
          <div role="img" className="flex items-center gap-1.5" aria-label={`Step ${frame.index + 1} of ${steps.length}`}>
            {steps.map(({ title }, index) => (
              <span key={title} aria-hidden="true" className={`h-1.5 rounded-full transition-[width,background-color] motion-reduce:transition-none ${index === frame.index ? "w-4 bg-[#c8c9f1]" : "w-1.5 bg-white/25"}`} />
            ))}
          </div>
        </div>
        {/* All steps share one grid cell so the tallest step sets the preview height. */}
        <div className="grid">
          {steps.map((step, index) => {
            const active = index === frame.index;

            return (
              <div key={step.title} aria-hidden={!active} className={`col-start-1 row-start-1 min-w-0 px-4 py-4 sm:px-5 ${active ? "" : "invisible"}`}>
                <PreviewStep
                  step={step}
                  characters={active ? frame.characters : step.command.length + 2}
                  animate={active}
                />
              </div>
            );
          })}
        </div>
      </div>
      <div className="flex min-h-12 justify-end text-sm leading-snug text-black/65">
        <div className="flex gap-3">
          <PreviewPlaybackButton playing={playing} label="AgentDB preview" onToggle={() => setPlaying((active) => !active)} />
          <button type="button" onClick={nextStep}
            className="min-h-11 cursor-pointer rounded-sm font-medium text-blue hover:underline focus-visible:outline-2 focus-visible:outline-offset-2">
            {frame.index === steps.length - 1 ? "Restart demo" : "Next step"}
          </button>
        </div>
      </div>
    </figure>
  );
}

function PreviewStep({ step, characters, animate }: { step: (typeof steps)[number]; characters: number; animate: boolean }) {
  const commandComplete = characters > step.command.length;
  const showResult = characters >= step.command.length + (step.sql ? 2 : 1);

  return (
    <>
    <p className="mb-3 font-sans text-base font-semibold text-[#eef0f8]">{step.title}</p>
    <div key={step.title} className="mb-5 grid items-start gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] md:gap-7">
      <div className={`min-w-0 py-2 ${step.sql ? "" : "md:col-span-2"}`}>
        <p className="mb-2 font-sans font-medium text-[#b9bcd0]">Python</p>
        <pre aria-label="Python command" className="min-h-12 leading-relaxed whitespace-pre-wrap [overflow-wrap:anywhere]">
          <code>
            {!commandComplete && (
              <span className="motion-reduce:hidden">{step.command.slice(0, characters)}</span>
            )}
            <span className={commandComplete ? "" : "hidden motion-reduce:inline"}>
              {step.sqlCall ? (
                <>
                  {step.command.slice(0, -step.sqlCall.length)}
                  <span className="rounded-md bg-[#c8c9f1]/15 px-1.5 py-0.5 text-[#dddfff]">{step.sqlCall}</span>
                </>
              ) : step.command}
            </span>
            {!commandComplete && (
              <span aria-hidden="true" className="relative inline-block h-[1em] w-0 translate-y-[0.12em] after:absolute after:left-px after:h-full after:w-2 after:bg-[#c8c9f1] after:content-[''] motion-reduce:hidden" />
            )}
          </code>
        </pre>
      </div>
      {step.sql && (
        <div className={`relative ml-3 min-w-0 rounded-2xl bg-[#30324a] p-4 shadow-lg shadow-black/20 [--callout-x:0px] [--callout-y:-8px] md:mt-4 md:ml-0 md:[--callout-x:-12px] md:[--callout-y:3px] ${commandComplete ? (animate ? "motion-safe:animate-[agentdb-callout_380ms_cubic-bezier(0.2,0.75,0.3,1)_both]" : "") : "invisible motion-reduce:visible"}`}>
          <span aria-hidden="true" className="absolute -top-1 left-5 size-2 rotate-45 bg-[#30324a] md:top-6 md:-left-1" />
          <p className="relative mb-2 font-sans font-semibold text-[#dddfff]">SQL · {step.sqlDescription}</p>
          <pre className="leading-relaxed whitespace-pre-wrap [overflow-wrap:anywhere]">
            <code>{step.sql}</code>
          </pre>
          <p className="mt-2 text-[#b9bcd0]">? = {step.parameter}</p>
        </div>
      )}
    </div>
    <div className="min-h-24 border-t border-white/15 pt-4">
      <dl className={`grid gap-x-4 gap-y-3 sm:grid-cols-[repeat(auto-fit,minmax(9rem,1fr))] ${showResult ? (animate ? "motion-safe:animate-[agentdb-result_200ms_ease-out_both]" : "") : "invisible motion-reduce:visible"}`}>
        {step.rows.map(([label, value]) => (
          <div key={label}>
            <dt className="font-sans text-xs text-[#b9bcd0]">{label}</dt>
            <dd className="mt-1 text-[#d4f0e2]">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
    </>
  );
}
