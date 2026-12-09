import { processRecommendations } from '../server/aiService.js';

export async function POST(request: Request): Promise<Response> {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json(
      { error: 'Cuerpo JSON inválido en la solicitud.' },
      { status: 400 }
    );
  }

  const result = await processRecommendations(payload);
  return Response.json(result.body, { status: result.status });
}
