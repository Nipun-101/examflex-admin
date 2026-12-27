/** Logo, wordmark and Admin badge for the dark public pages (landing and sign-in). */
export function BrandLockup() {
  return (
    <span className="flex items-center gap-3 text-white">
      <span className="flex h-11 w-11 items-center justify-center rounded-[14px] bg-console-lime text-console-ink">
        <svg
          className="h-7 w-7"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M3 7.5c3-1.4 6-1.2 9 1 3-2.2 6-2.4 9-1v11c-3-1.4-6-1.2-9 1-3-2.2-6-2.4-9-1z M12 8.5v11 M15 3c2 0 3.5 1 3.5 3-2 0-3.5-1-3.5-3z" />
        </svg>
      </span>
      <span className="text-2xl font-bold tracking-[-0.03em]">examflex</span>
      <span className="rounded-xl border border-console-lime px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.1em] text-console-lime">
        Admin
      </span>
    </span>
  );
}
