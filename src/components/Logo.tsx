export function HeartSeal({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={className}>
      <path
        fill="currentColor"
        d="M16 28s-11-6.6-11-14.2C5 9.4 8.2 6.5 11.6 6.5c2 0 3.6 1 4.4 2.5.8-1.5 2.4-2.5 4.4-2.5 3.4 0 6.6 2.9 6.6 7.3C27 21.4 16 28 16 28z"
      />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="flex items-center gap-2 font-display text-xl tracking-wide">
      <HeartSeal className="h-6 w-6 text-scarlet" />
      <span>
        Date <em className="font-script text-2xl not-italic text-rose">or</em> No Date
      </span>
    </span>
  );
}
