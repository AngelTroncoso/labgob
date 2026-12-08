import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GUIDE_PHASES,
  GUIDE_STEPS,
  RAG_CHUNKS,
  SAMPLE_PROJECT_ANSWERS,
} from '../data/guideData';
import {
  buildUserContextSummary,
  computeProgressMetrics,
  filterSteps,
  groupStepsByPhase,
  retrieveRelevantChunks,
  tokenize,
} from './rag';

test('tokenize normalizes Spanish accents and removes stopwords', () => {
  const tokens = tokenize('¿Cómo diseñar la evaluación de riesgos y sesgos en IA?');
  assert.ok(tokens.includes('disenar'));
  assert.ok(tokens.includes('evaluacion'));
  assert.ok(tokens.includes('riesgos'));
  assert.ok(tokens.includes('sesgos'));
  assert.equal(tokens.includes('de'), false);
  assert.equal(tokens.includes('la'), false);
});

test('retrieveRelevantChunks retrieves Wizard-of-Oz prototype chunk accurately', () => {
  const results = retrieveRelevantChunks(
    '¿Qué tipo de prototipo Wizard of Oz y Sandbox recomienda la guía?',
    RAG_CHUNKS,
    3
  );
  assert.equal(results.length, 3);
  assert.equal(results[0].chunk.stepNumber, 7);
  assert.ok(results[0].chunk.id.includes('paso7'));
});

test('retrieveRelevantChunks retrieves Data and Concept Drift chunk for Paso 10', () => {
  const results = retrieveRelevantChunks(
    '¿Cómo detectar Data Drift y Concept Drift y reentrenar en entorno real?',
    RAG_CHUNKS,
    3
  );
  assert.equal(results[0].chunk.stepNumber, 10);
});

test('retrieveRelevantChunks retrieves Responsible AI principles and DPIA', () => {
  const results = retrieveRelevantChunks(
    'DPIA privacidad derechos ARCO equidad TPR gap',
    RAG_CHUNKS,
    3
  );
  assert.equal(results[0].chunk.stepNumber, 4);
});

test('filterSteps filters 10 steps across the 3 phases accurately', () => {
  assert.equal(GUIDE_STEPS.length, 10);
  assert.equal(GUIDE_PHASES.length, 3);

  const fase1 = filterSteps(GUIDE_STEPS, 'explorar', '');
  const fase2 = filterSteps(GUIDE_STEPS, 'desarrollar', '');
  const fase3 = filterSteps(GUIDE_STEPS, 'entorno-real', '');

  assert.deepEqual(
    fase1.map((s) => s.number),
    [1, 2, 3, 4, 5, 6]
  );
  assert.deepEqual(
    fase2.map((s) => s.number),
    [7, 8, 9]
  );
  assert.deepEqual(
    fase3.map((s) => s.number),
    [10]
  );

  const searchUat = filterSteps(GUIDE_STEPS, 'all', 'UAT');
  assert.deepEqual(
    searchUat.map((s) => s.number),
    [8]
  );

  const grouped = groupStepsByPhase(GUIDE_STEPS, GUIDE_PHASES);
  assert.equal(grouped.length, 3);
  assert.equal(grouped[0].steps.length, 6);
  assert.equal(grouped[1].steps.length, 3);
  assert.equal(grouped[2].steps.length, 1);
});

test('computeProgressMetrics tracks answered, AI-suggested, and pending questions', () => {
  const metrics = computeProgressMetrics(GUIDE_STEPS, SAMPLE_PROJECT_ANSWERS);
  assert.ok(metrics.totalQuestions >= 40);
  assert.equal(metrics.userAnsweredCount, 6);
  assert.equal(metrics.aiSuggestedCount, 0);
  assert.equal(metrics.byStep[1].answered, 6);
  assert.equal(metrics.byStep[2].answered, 0);

  const withAi = {
    ...SAMPLE_PROJECT_ANSWERS,
    p2_q1_aproximaciones: {
      text: 'Comparar ML tabular vs LLM con RAG.',
      source: 'ai' as const,
      updatedAt: '2026-12-08T10:20:00.000Z',
    },
  };
  const updatedMetrics = computeProgressMetrics(GUIDE_STEPS, withAi);
  assert.equal(updatedMetrics.aiSuggestedCount, 1);
  assert.equal(updatedMetrics.answeredCount, 7);
});

test('buildUserContextSummary formats prior answers and excludes target question', () => {
  const summary = buildUserContextSummary(
    GUIDE_STEPS,
    SAMPLE_PROJECT_ANSWERS,
    'p1_q2_alcance'
  );
  assert.ok(summary.includes('Paso 1: Entendimiento del problema'));
  assert.ok(summary.includes('1.1 Reto del sector público'));
  assert.equal(summary.includes('1.2 Alcance geográfico'), false);
});
