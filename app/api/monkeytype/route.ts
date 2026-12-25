import { NextResponse } from "next/server";

type MonkeytypeResult = Record<string, unknown>;

type CacheEntry = {
  result: MonkeytypeResult[];
  fetchedAt: number;
};

type FetchOutcome =
  | { ok: true; result: MonkeytypeResult[] }
  | {
      ok: false;
      error: string;
      details: {
        status: number;
        retryAfter?: number;
        resetAt?: string | null;
      };
    };

const RESULT_URL = "https://api.monkeytype.com/results?offset=0";
// Monkeytype ApeKeys allow 30 results requests per day. Refresh every 6 hours
// so normal traffic stays well below that limit.
const CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const CACHE_REVALIDATE_SECONDS = CACHE_TTL_MS / 1000;

let cachedResult: CacheEntry | null = null;
let inFlight: Promise<FetchOutcome> | null = null;
let recentFailure: {
  outcome: Extract<FetchOutcome, { ok: false }>;
  retryAt: number;
} | null = null;

async function fetchResults(apiKey: string): Promise<FetchOutcome> {
  try {
    const response = await fetch(RESULT_URL, {
      headers: {
        Authorization: `ApeKey ${apiKey}`,
        "Content-Type": "application/json",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    const payload = await response.json().catch(() => null);

    if (!response.ok) {
      const retryAfter = response.headers.get("retry-after");
      return {
        ok: false,
        error:
          payload?.message ??
          payload?.error ??
          `Failed to fetch Monkeytype data (HTTP ${response.status})`,
        details: {
          status: response.status,
          retryAfter: retryAfter ? Number(retryAfter) : undefined,
          resetAt: response.headers.get("x-ratelimit-reset"),
        },
      };
    }

    const result = Array.isArray(payload?.data) ? payload.data : [];
    cachedResult = { result, fetchedAt: Date.now() };
    recentFailure = null;
    return { ok: true, result };
  } catch {
    return {
      ok: false,
      error: "Failed to fetch Monkeytype data",
      details: { status: 500 },
    };
  }
}

async function getResults(apiKey: string): Promise<FetchOutcome> {
  if (cachedResult && Date.now() - cachedResult.fetchedAt < CACHE_TTL_MS) {
    return { ok: true, result: cachedResult.result };
  }

  if (recentFailure && Date.now() < recentFailure.retryAt) {
    return recentFailure.outcome;
  }

  if (!inFlight) {
    inFlight = fetchResults(apiKey).finally(() => {
      inFlight = null;
    });
  }
  const outcome = await inFlight;

  if (!outcome.ok) {
    const retryAfterMs = outcome.details.retryAfter
      ? outcome.details.retryAfter * 1000
      : 5 * 60 * 1000;
    recentFailure = {
      outcome,
      retryAt: Date.now() + Math.min(Math.max(retryAfterMs, 60 * 1000), CACHE_TTL_MS),
    };
  }

  return outcome;
}

export async function GET() {
  const apiKey = process.env.MONKEYTYPE_APE_KEY?.trim();

  if (!apiKey) {
    return NextResponse.json(
      { error: "Missing MONKEYTYPE_APE_KEY" },
      { status: 500 },
    );
  }

  const outcome = await getResults(apiKey);

  if (!outcome.ok) {
    // Keep the portfolio useful when Monkeytype is rate limiting or down:
    // serve the last successful response if there is one.
    if (cachedResult) {
      return NextResponse.json(
        { result: cachedResult.result, stale: true },
        {
          headers: {
            "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
            "X-Monkeytype-Cache": "stale",
          },
        },
      );
    }

    return NextResponse.json(
      {
        error: outcome.error,
        details: outcome.details,
      },
      { status: 502 },
    );
  }

  return NextResponse.json(
    { result: outcome.result, stale: false },
    {
      headers: {
        "Cache-Control": `public, s-maxage=${CACHE_REVALIDATE_SECONDS}, stale-while-revalidate=600`,
      },
    },
  );
}
