import { NextResponse } from "next/server";

export async function GET() {
  const apiKey =
    process.env.WEATHER_API_KEY?.trim() ||
    process.env.NEXT_PUBLIC_WEATHER_APP_API_KEY?.trim();

  if (!apiKey) {
    return NextResponse.json(
      { error: "Missing WEATHER_API_KEY" },
      { status: 500 },
    );
  }

  const url = new URL("https://api.openweathermap.org/data/2.5/weather");
  url.searchParams.set("q", "jember");
  url.searchParams.set("units", "metric");
  url.searchParams.set("APPID", apiKey);

  try {
    const response = await fetch(url.toString(), {
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      return NextResponse.json(
        {
          error: "Failed to fetch weather data",
          details: data?.message ?? `HTTP ${response.status}`,
        },
        { status: 502 },
      );
    }

    return NextResponse.json(
      { data },
      {
        headers: {
          "Cache-Control": "public, s-maxage=600, stale-while-revalidate=300",
        },
      },
    );
  } catch {
    return NextResponse.json(
      { error: "Failed to fetch weather data" },
      { status: 500 },
    );
  }
}
