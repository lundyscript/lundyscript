import { NextResponse } from 'next/server';

export async function GET() {
  const url = 'https://wakatime.com/api/v1/users/current/all_time_since_today';
  const url_stats = 'https://wakatime.com/api/v1/users/current/stats';

  const apiKey = process.env.WAKATIME_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json(
      { error: 'Missing WAKATIME_API_KEY' },
      { status: 500 },
    );
  }

  const headers = {
    Authorization: `Basic ${Buffer.from(apiKey).toString('base64')}`,
    'Content-Type': 'application/json',
  };

  try {
    const [pRes, resultRes] = await Promise.all([
      fetch(url, { headers }),
      fetch(url_stats, { headers }),
    ]);

    const pData = await pRes.json().catch(() => null);
    const resultData = await resultRes.json().catch(() => null);
    console.log(pData);
    console.log(resultData);

    if (!pRes.ok || !resultRes.ok) {
      return NextResponse.json(
        {
          error: 'Failed to fetch WakaTime data',
          details: {
            all_time_since_today: pRes.ok
              ? 'ok'
              : (pData?.error ?? pData?.message ?? `HTTP ${pRes.status}`),
            stats: resultRes.ok
              ? 'ok'
              : (resultData?.error ?? resultData?.message ?? `HTTP ${resultRes.status}`),
          },
        },
        { status: 502 },
      );
    }

    return NextResponse.json(
      {
        profile: pData?.data ?? null,
        result: resultData?.data ?? null,
      },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=600',
        },
      },
    );
  } catch {
    return NextResponse.json(
      { error: 'Failed to fetch WakaTime data' },
      { status: 500 },
    );
  }
}
