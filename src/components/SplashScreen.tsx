"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const SPLASH_DURATION_MS = 10_000;

export default function SplashScreen() {
  const router = useRouter();
  const [elapsedMs, setElapsedMs] = useState(0);

  useEffect(() => {
    const startTime = Date.now();

    const intervalId = window.setInterval(() => {
      const nextElapsed = Math.min(SPLASH_DURATION_MS, Date.now() - startTime);
      setElapsedMs(nextElapsed);
      if (nextElapsed >= SPLASH_DURATION_MS) {
        window.clearInterval(intervalId);
      }
    }, 50);

    const redirectTimer = window.setTimeout(() => {
      router.replace("/dashboard");
    }, SPLASH_DURATION_MS);

    return () => {
      window.clearInterval(intervalId);
      window.clearTimeout(redirectTimer);
    };
  }, [router]);

  const progress = Math.min(100, Math.round((elapsedMs / SPLASH_DURATION_MS) * 100));
  const secondsRemaining = Math.max(0, Math.ceil((SPLASH_DURATION_MS - elapsedMs) / 1000));

  return (
    <main className="relative flex min-h-screen w-full flex-col items-center justify-center overflow-hidden bg-neutral-950 px-5 py-8 text-white select-none">
      {/* 3D Low-Poly Geometric Background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: "url('/images/nextor-poly-bg.jpg')" }}
      />
      {/* Subtle dark vignette for crisp wordmark contrast */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(10,12,16,0.28)_0%,rgba(5,7,10,0.72)_100%)]"
      />

      {/* Centered Geometric NEXTOR Wordmark & Minimal Loading Sign */}
      <div className="relative z-10 flex w-full max-w-2xl flex-col items-center text-center">
        <h1 className="sr-only">NEXTOR</h1>

        {/* Azonix-inspired Geometric Display Wordmark */}
        <svg
          viewBox="0 0 584 90"
          role="img"
          aria-label="NEXTOR"
          className="h-auto w-full max-w-[300px] drop-shadow-[0_10px_28px_rgba(0,0,0,0.65)] sm:max-w-[440px] md:max-w-[540px]"
        >
          {/* N */}
          <path
            d="M12 85 V5 H25 L70 64 V5 H83 V85 H70 L25 26 V85 Z"
            fill="#FFFFFF"
          />
          {/* E */}
          <path
            d="M112 5 H176 V18 H125 V38.5 H166 V51.5 H125 V72 H176 V85 H112 Z"
            fill="#FFFFFF"
          />
          {/* X */}
          <path
            d="M202 5 H218 L280 85 H264 Z M264 5 H280 L218 85 H202 Z"
            fill="#FFFFFF"
          />
          {/* T */}
          <path
            d="M302 5 H376 V18 H345.5 V85 H332.5 V18 H302 Z"
            fill="#FFFFFF"
          />
          {/* O */}
          <circle
            cx="436"
            cy="45"
            r="33.5"
            stroke="#FFFFFF"
            strokeWidth="13"
            fill="none"
          />
          {/* R */}
          <path
            fillRule="evenodd"
            d="M504 5 H544 A22.5 22.5 0 0 1 544 50 H517 V85 H504 V5 Z M517 18 V37 H543 A9.5 9.5 0 0 0 543 18 H517 Z"
            fill="#FFFFFF"
          />
          <path
            d="M537 48 H552 L572 85 H556 Z"
            fill="#FFFFFF"
          />
        </svg>

        {/* Minimal Loading Sign (10s transition) */}
        <div
          role="status"
          aria-live="polite"
          className="mt-8 flex w-full max-w-[260px] flex-col items-center gap-3 sm:mt-10 sm:max-w-[300px]"
        >
          <div className="flex items-center gap-3">
            <div className="relative h-5 w-5" aria-label="Loading">
              <div className="absolute inset-0 rounded-full border-2 border-white/20" />
              <div className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-orange-500 border-r-white" />
            </div>
            <span className="font-mono text-xs font-semibold tracking-[0.22em] text-orange-500">
              {secondsRemaining}S
            </span>
          </div>

          <div className="h-[3px] w-full overflow-hidden rounded-full bg-white/15">
            <div
              className="h-full rounded-full bg-gradient-to-r from-orange-500 to-white transition-[width] duration-75 ease-linear"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </div>
    </main>
  );
}
