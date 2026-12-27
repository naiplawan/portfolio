import { NextResponse } from 'next/server';
import { getProjectArchive } from '@/lib/data/projects-data';

export async function GET() {
  const archive = await getProjectArchive();
  return NextResponse.json(archive, {
    headers: {
      'Cache-Control': archive.source === 'github'
        ? 'public, s-maxage=3600, stale-while-revalidate=86400'
        : 'no-store',
    },
  });
}
