import test from 'node:test';
import assert from 'node:assert/strict';
import { POST as ragChatPost } from '../api/rag-chat.js';
import { POST as recommendationsPost } from '../api/recommendations.js';
import {
  extractGeminiError,
  getModelName,
  processRagChat,
  processRecommendations,
  processSuggestAnswer,
} from './aiService.js';

test('getModelName defaults to gemini-4-hydrogen and respects GEMINI_MODEL env override', () => {
  const prev = process.env.GEMINI_MODEL;
  delete process.env.GEMINI_MODEL;
  assert.equal(getModelName(), 'gemini-4-hydrogen');

  process.env.GEMINI_MODEL = 'gemini-3.1-flash-lite';
  assert.equal(getModelName(), 'gemini-3.1-flash-lite');

  if (prev === undefined) {
    delete process.env.GEMINI_MODEL;
  } else {
    process.env.GEMINI_MODEL = prev;
  }
});

test('processRagChat validates missing message cleanly', async () => {
  const res = await processRagChat({ message: '   ' });
  assert.equal(res.status, 400);
  assert.match(String(res.body.error), /consulta/i);
});

test('processSuggestAnswer rejects missing prior context unless customChunks provided', async () => {
  const res = await processSuggestAnswer({
    stepNumber: 1,
    questionId: 'p1_q1_reto',
    answers: {},
    customChunks: [],
  });
  assert.equal(res.status, 400);
  assert.match(String(res.body.error), /Responde primero/i);
});

test('Vercel /api/rag-chat POST returns 400 JSON on malformed body', async () => {
  const req = new Request('https://example.vercel.app/api/rag-chat', {
    method: 'POST',
    body: '{bad-json',
    headers: { 'Content-Type': 'application/json' },
  });
  const response = await ragChatPost(req);
  assert.equal(response.status, 400);
  const json = (await response.json()) as { error?: string };
  assert.match(String(json.error), /JSON/i);
});

test('processRecommendations rejects empty matrix cleanly', async () => {
  const res = await processRecommendations({ answers: {} });
  assert.equal(res.status, 400);
  assert.match(String(res.body.error), /Completa al menos algunas respuestas/i);
});

test('extractGeminiError maps auth, quota, unavailable, and missing-key errors', () => {
  assert.equal(
    extractGeminiError(new Error('GEMINI_API_KEY no está configurada')).status,
    503
  );
  assert.equal(
    extractGeminiError(new Error('403 PERMISSION_DENIED')).status,
    403
  );
  assert.equal(
    extractGeminiError(new Error('429 RESOURCE_EXHAUSTED')).status,
    429
  );
  assert.equal(
    extractGeminiError(new Error('503 UNAVAILABLE')).status,
    503
  );
  assert.equal(
    extractGeminiError(new Error('404 NOT_FOUND: models/gemini-x not found')).status,
    404
  );
});

test('Vercel /api/recommendations POST returns 400 JSON on malformed body', async () => {
  const req = new Request('https://example.vercel.app/api/recommendations', {
    method: 'POST',
    body: 'not-json',
    headers: { 'Content-Type': 'application/json' },
  });
  const response = await recommendationsPost(req);
  assert.equal(response.status, 400);
  const json = (await response.json()) as { error?: string };
  assert.match(String(json.error), /JSON/i);
});
