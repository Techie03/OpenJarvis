import { NextRequest, NextResponse } from 'next/server';
import Groq from 'groq-sdk';

export const runtime = 'edge';

export async function POST(req: NextRequest) {
  const { apiKey } = await req.json().catch(() => ({}));
  const finalApiKey = apiKey || process.env.GROQ_API_KEY;
  if (!finalApiKey) return NextResponse.json({ models: [] });

  try {
    const client = new Groq({ apiKey });
    const list = await client.models.list();
    return NextResponse.json({ models: list.data });
  } catch {
    return NextResponse.json({ models: [] });
  }
}
