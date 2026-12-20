import { HeartSeal } from "@/components/Logo";

export type EnvelopeState = "sealed" | "chosen" | "opened" | "dimmed";

interface EnvelopeProps {
  number: number;
  state?: EnvelopeState;
  idea?: string;
  onSelect?: () => void;
  disabled?: boolean;
  className?: string;
}

/** A love-letter envelope with a wax seal. Opened envelopes show their idea. */
export function Envelope({ number, state = "sealed", idea, onSelect, disabled, className = "" }: EnvelopeProps) {
  const opened = state === "opened";
  const interactive = Boolean(onSelect) && !disabled && !opened;

  const body = (
    <div
      className={[
        "relative aspect-[4/3] w-full overflow-hidden rounded-lg border transition duration-300",
        opened
          ? "border-cream/10 bg-night"
          : "border-crimson/60 bg-linear-to-br from-crimson via-[#8d0e19] to-wine shadow-lg shadow-black/50",
        state === "chosen" ? "ring-4 ring-gold animate-pulse-ring" : "",
        state === "dimmed" ? "opacity-30" : "",
        interactive ? "group-hover:-translate-y-1 group-hover:shadow-crimson/40" : "",
      ].join(" ")}
    >
      {opened ? (
        <div className="flex h-full flex-col items-center justify-center gap-1 p-2 text-center">
          <span className="text-[10px] uppercase tracking-widest text-cream/40">No. {number}</span>
          <p className="line-clamp-3 font-display text-xs leading-snug text-cream/70 line-through decoration-crimson/70 sm:text-sm">
            {idea}
          </p>
        </div>
      ) : (
        <>
          {/* Flap */}
          <div
            className="absolute inset-x-0 top-0 h-1/2 bg-linear-to-b from-[#d0182a] to-[#9a0f1c]"
            style={{ clipPath: "polygon(0 0, 100% 0, 50% 100%)" }}
          />
          {/* Side folds */}
          <div
            className="absolute inset-0 bg-black/15"
            style={{ clipPath: "polygon(0 0, 50% 55%, 0 100%)" }}
          />
          <div
            className="absolute inset-0 bg-black/15"
            style={{ clipPath: "polygon(100% 0, 50% 55%, 100% 100%)" }}
          />
          {/* Wax seal */}
          <div className="absolute left-1/2 top-1/2 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-[radial-gradient(circle_at_35%_30%,#3a3a3a,#0b0607)] shadow-md shadow-black/70 ring-2 ring-black/40 sm:h-14 sm:w-14">
            <HeartSeal className="absolute h-8 w-8 text-crimson/40 sm:h-10 sm:w-10" />
            <span className="relative font-display text-lg font-bold text-cream sm:text-xl">{number}</span>
          </div>
        </>
      )}
    </div>
  );

  if (!onSelect) return <div className={className}>{body}</div>;

  return (
    <button
      type="button"
      onClick={onSelect}
      disabled={!interactive}
      aria-label={opened ? `Envelope ${number}, opened: ${idea}` : `Envelope ${number}`}
      className={`group block w-full text-left disabled:cursor-default ${className}`}
    >
      {body}
    </button>
  );
}
