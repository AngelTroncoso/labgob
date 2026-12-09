import test from 'node:test';
import assert from 'node:assert/strict';
import { GUIDE_STEPS, type AnswersMap } from '../data/guideData.js';
import { buildAttachedDocument } from './customRag.js';
import {
  buildInstantBotGobDraft,
  findNextMissingQuestion,
  getBotGobGreeting,
} from './botGob.js';

test('findNextMissingQuestion locates next empty field in active step and advances across steps', () => {
  const firstStep = GUIDE_STEPS[0];
  const q1 = firstStep.matrixSections[0].questions[0];
  const q2 = firstStep.matrixSections[0].questions[1];

  const answers: AnswersMap = {
    [q1.id]: {
      text: 'Demora en postulaciones regionales.',
      source: 'user',
      updatedAt: '2026-12-08T00:00:00Z',
    },
  };

  const next = findNextMissingQuestion(GUIDE_STEPS, answers, 1, q1.id);
  assert.ok(next);
  assert.equal(next.step.number, 1);
  assert.equal(next.question.id, q2.id);
  assert.equal(next.remainingInStep, 14);
});

test('findNextMissingQuestion moves to Step 2 when Step 1 is completely filled', () => {
  const answers: AnswersMap = {};
  for (const sec of GUIDE_STEPS[0].matrixSections) {
    for (const q of sec.questions) {
      answers[q.id] = {
        text: 'Respondida',
        source: 'user',
        updatedAt: '2026-12-08T00:00:00Z',
      };
    }
  }

  const next = findNextMissingQuestion(GUIDE_STEPS, answers, 1);
  assert.ok(next);
  assert.equal(next.step.number, 2);
});

test('buildInstantBotGobDraft weaves prior project context and attached document snippets', () => {
  const step = GUIDE_STEPS[0];
  const section = step.matrixSections[0];
  const question = section.questions[1]; // 1.2 Alcance
  const answers: AnswersMap = {
    p1_q1_reto: {
      text: 'Reducir demoras en revisión de subsidios habitacionales.',
      source: 'user',
      updatedAt: '2026-12-08T00:00:00Z',
    },
  };
  const doc = buildAttachedDocument(
    'doc_norma',
    'decreto-alcance.txt',
    'texto',
    'El alcance geográfico cubre las 16 regiones de Chile y oficinas regionales.'
  );

  const draft = buildInstantBotGobDraft(
    step,
    section,
    question,
    answers,
    doc.chunks
  );

  assert.ok(draft.draftText.includes('subsidios habitacionales'));
  assert.ok(draft.draftText.includes('decreto-alcance.txt'));
  assert.ok(draft.friendlyTip.includes('1.2'));
});

test('getBotGobGreeting returns celebratory message when all fields are completed', () => {
  const msg = getBotGobGreeting(GUIDE_STEPS[0], 0, 0, null);
  assert.match(msg, /62 campos/i);
});
