export function PreviewPlaybackButton({
  playing,
  label,
  onToggle,
}: {
  playing: boolean;
  label: string;
  onToggle: () => void;
}) {
  const action = playing ? "Pause" : "Resume";

  return (
    <button type="button" onClick={onToggle}
      aria-label={`${action} ${label}`}
      className="inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-sm font-medium text-blue hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 motion-reduce:hidden">
      <svg aria-hidden="true" viewBox="0 0 12 12" className="size-3 fill-current">
        <path d={playing ? "M2 1h3v10H2z M7 1h3v10H7z" : "M2 1l9 5-9 5z"} />
      </svg>
      {action}
    </button>
  );
}
