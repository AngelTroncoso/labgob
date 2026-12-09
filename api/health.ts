export async function GET(): Promise<Response> {
  return Response.json({
    ok: true,
    runtime: 'vercel-serverless',
    hasGeminiKey: Boolean(process.env.GEMINI_API_KEY?.trim()),
  });
}
