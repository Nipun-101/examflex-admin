"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BrandLockup } from "@/app/components/BrandLockup";

function safeNextPath(): string {
  if (typeof window === "undefined") {
    return "/admin";
  }
  const raw = new URLSearchParams(window.location.search).get("next");
  if (
    !raw ||
    !raw.startsWith("/") ||
    raw.startsWith("//") ||
    raw.startsWith("/login")
  ) {
    return "/admin";
  }
  return raw;
}

const FIELD_CLASS =
  "min-h-[52px] w-full rounded-2xl border border-console-line bg-white px-4 text-base text-console-ink placeholder:text-console-muted focus:border-console-ink focus:outline-none focus:ring-2 focus:ring-console-green";

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        setError(
          typeof data.message === "string"
            ? data.message
            : "Invalid username or password"
        );
        return;
      }

      router.replace(safeNextPath());
      router.refresh();
    } catch {
      setError("Unable to sign in. Is the API running?");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen min-h-[100dvh] flex-col gap-7 bg-console-ink px-5 pb-8 pt-6 text-white min-[861px]:gap-10 min-[861px]:px-[72px] min-[861px]:pb-14 min-[861px]:pt-10">
      <header>
        <Link
          href="/"
          aria-label="ExamFlex Admin home"
          className="inline-flex rounded-[14px] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-white"
        >
          <BrandLockup />
        </Link>
      </header>

      <main className="flex flex-1 flex-wrap content-center items-center justify-center gap-8 min-[861px]:justify-between min-[861px]:gap-16">
        {/* Brand copy is dropped on small screens so the form is visible without scrolling. */}
        <section className="hidden min-w-0 max-w-[520px] flex-[1_1_360px] flex-col gap-7 min-[861px]:flex">
          <p className="text-[56px] font-bold leading-[1.04] tracking-[-0.04em]">
            Run the <span className="text-console-lime">catalog</span> with clarity.
          </p>
          <p className="text-[19px] leading-[1.6] text-[#C5D6CC]">
            Questions, papers, and commerce tools for ExamFlex staff.
          </p>
        </section>

        <div className="w-full max-w-md rounded-[26px] bg-console-canvas p-6 text-console-ink min-[861px]:p-10">
          <h1 className="text-2xl font-bold tracking-[-0.02em] min-[861px]:text-3xl">
            Admin sign in
          </h1>
          <p className="mt-2 text-sm leading-6 text-console-muted">
            Use your admin username and password. Student OTP login is separate.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <label className="block space-y-1.5">
              <span className="text-sm font-semibold">Username</span>
              <input
                className={FIELD_CLASS}
                type="text"
                autoComplete="username"
                placeholder="Username"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                required
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-sm font-semibold">Password</span>
              <input
                className={FIELD_CLASS}
                type="password"
                autoComplete="current-password"
                placeholder="Password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
            </label>

            {error ? (
              <p className="text-sm font-semibold text-console-danger" role="alert">
                {error}
              </p>
            ) : null}

            <button
              type="submit"
              className="min-h-[56px] w-full rounded-full bg-console-ink text-base font-bold text-white hover:bg-console-ink-hover focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-console-green disabled:cursor-not-allowed disabled:opacity-[0.65] disabled:hover:bg-console-ink"
              disabled={loading}
            >
              {loading ? "Signing in…" : "Sign in"}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
