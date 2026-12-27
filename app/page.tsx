import Link from "next/link";
import { BrandLockup } from "@/app/components/BrandLockup";

type ConsoleTile = {
  name: string;
  /** Background colour plus placement in the three-column grid (above 860px). */
  className: string;
  iconPath: string;
  artPath: string;
};

/** Decorative summary of what the console holds; the tiles are intentionally not links. */
const CONSOLE_TILES: ConsoleTile[] = [
  {
    name: "Question bank",
    className: "bg-console-lime min-[861px]:col-start-1 min-[861px]:row-start-1 min-[861px]:row-span-2",
    iconPath: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3 M12 17h.01",
    artPath: "M4 8h112 M4 20h84 M4 32h58",
  },
  {
    name: "Mock tests",
    className: "bg-[#E9E7F4] min-[861px]:col-start-2 min-[861px]:col-span-2 min-[861px]:row-start-1",
    iconPath: "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z M14 2v6h6 M9 15l2 2 4-4",
    artPath: "M4 20h28 M40 20h28 M76 20h28 M112 20h4",
  },
  {
    name: "Uploads",
    className: "bg-[#F2EFE6] min-[861px]:col-start-2 min-[861px]:row-start-2",
    iconPath: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4 M17 8l-5-5-5 5 M12 3v12",
    artPath: "M30 34V6 M18 16l12-12 12 12 M60 36h50",
  },
  {
    name: "Learners",
    className: "bg-white min-[861px]:col-start-3 min-[861px]:row-start-2",
    iconPath:
      "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M22 21v-2a4 4 0 0 0-3-3.87 M16 3.13a4 4 0 0 1 0 7.75",
    artPath:
      "M6 20a9 9 0 1 0 18 0a9 9 0 1 0 -18 0 M30 20a9 9 0 1 0 18 0a9 9 0 1 0 -18 0 M54 20a9 9 0 1 0 18 0a9 9 0 1 0 -18 0",
  },
  {
    name: "Accounting",
    className: "bg-[#F4DDD2] min-[861px]:col-start-1 min-[861px]:row-start-3",
    iconPath: "M5 2h14v20H5z M8 6h8 M8 11h.01 M12 11h.01 M16 11h.01 M8 15h.01 M12 15h.01 M16 15h.01",
    artPath: "M10 38V24 M34 38V10 M58 38V18 M82 38V4 M106 38V22",
  },
  {
    name: "Commerce health",
    className: "bg-[#E3EEDC] min-[861px]:col-start-2 min-[861px]:col-span-2 min-[861px]:row-start-3",
    iconPath: "M22 12h-4l-3 9L9 3l-3 9H2",
    artPath: "M4 24h30l8-18 12 36 8-18h54",
  },
];

export default function Home() {
  return (
    <div className="flex min-h-screen min-h-[100dvh] flex-col gap-7 bg-console-ink px-5 pb-8 pt-6 text-white min-[861px]:gap-10 min-[861px]:px-[72px] min-[861px]:pb-14 min-[861px]:pt-10">
      <header>
        <BrandLockup />
      </header>

      <main className="flex flex-1 flex-wrap content-center items-center gap-8 min-[861px]:gap-16">
        <section className="flex min-w-0 flex-[1_1_480px] flex-col gap-7">
          <h1 className="text-[clamp(34px,10.75vw,42px)] font-bold leading-[1.04] tracking-[-0.04em] min-[861px]:text-[68px]">
            Staff console for the <span className="text-console-lime">question bank</span> and
            papers.
          </h1>
          <p className="max-w-[520px] text-base leading-[1.6] text-[#C5D6CC] min-[861px]:text-[19px]">
            Manage catalog, uploads, and mock tests from one place — this is not the student app.
          </p>
          <div>
            <Link
              href="/login"
              className="inline-flex min-h-[56px] w-full items-center justify-center gap-2.5 rounded-full bg-console-lime px-8 text-base font-bold text-console-ink hover:bg-[#E8F2B8] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-white min-[861px]:w-auto"
            >
              Sign in to admin
              <svg
                className="h-5 w-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M5 12h14 M13 6l6 6-6 6" />
              </svg>
            </Link>
          </div>
        </section>

        {/* 520px basis keeps tile names inside their tiles when the columns sit side by side. */}
        <ul
          aria-label="Inside the console"
          className="grid min-w-0 max-w-[640px] flex-[1_1_520px] auto-rows-[minmax(150px,auto)] grid-cols-2 gap-3 min-[861px]:auto-rows-[170px] min-[861px]:grid-cols-3 min-[861px]:gap-4"
        >
          {CONSOLE_TILES.map((tile) => (
            <li
              key={tile.name}
              className={`flex min-w-0 flex-col justify-between rounded-[22px] p-4 text-console-ink min-[861px]:rounded-[26px] min-[1400px]:p-[22px] ${tile.className}`}
            >
              <div className="flex items-center gap-3 max-[389px]:flex-col max-[389px]:items-start max-[389px]:gap-2">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/70">
                  <svg
                    className="h-5 w-5"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d={tile.iconPath} />
                  </svg>
                </span>
                <span className="text-base font-bold leading-tight tracking-[-0.02em] min-[1400px]:text-[19px]">
                  {tile.name}
                </span>
              </div>
              <svg
                className="h-[46px] w-[140px] max-w-full opacity-[0.55]"
                viewBox="0 0 120 40"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d={tile.artPath} />
              </svg>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
