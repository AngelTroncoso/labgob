import test from 'node:test';
import assert from 'node:assert/strict';
import { GUIDE_STEPS, RAG_CHUNKS, type AnswersMap } from '../data/guideData.ts';
import {
  anonymizePII,
  detectPotentialPII,
  evaluateInternalCompliance,
} from './selfCompliance.ts';

test('detectPotentialPII detects Chilean RUT, email, and phone numbers', () => {
  const sample =
    'Contactar a juan.perez@minvu.gob.cl, RUT 12.345.678-K, tel +56 9 8765 4321.';
  const findings = detectPotentialPII(sample);

  assert.equal(findings.length, 3);
  assert.deepEqual(
    findings.map((f) => f.type),
    ['rut', 'email', 'phone']
  );
  assert.equal(findings[0].matches[0], '12.345.678-K');
});

test('anonymizePII redacts RUT, email, and phone without altering clean context', () => {
  const dirty =
    'Analista ana@servicio.cl con RUT 16455221-9 y fono 981234567 revisa subsidios.';
  const clean = anonymizePII(dirty);

  assert.ok(clean.includes('[CORREO_ANONIMIZADO]'));
  assert.ok(clean.includes('[RUT_ANONIMIZADO]'));
  assert.ok(clean.includes('[TELEFONO_ANONIMIZADO]'));
  assert.equal(detectPotentialPII(clean).length, 0);
});

test('evaluateInternalCompliance flags PII exposure and RAG issue reports accurately', () => {
  const answersWithPii: AnswersMap = {
    p1_q1_reto: {
      text: 'Demora en revisión para postulante RUT 11.222.333-4.',
      source: 'user',
      updatedAt: '2026-12-08T00:00:00Z',
    },
    p1_q2_alcance: {
      text: 'Cobertura en tres regiones piloto.',
      source: 'ai',
      updatedAt: '2026-12-08T00:00:00Z',
    },
  };

  const report = evaluateInternalCompliance(
    GUIDE_STEPS,
    RAG_CHUNKS,
    answersWithPii,
    [
      {
        messageId: 'm1',
        rating: 'issue',
        timestamp: '2026-12-08T00:00:00Z',
      },
    ],
    { comp_p1: true, comp_p2: true }
  );

  assert.equal(report.totalCriteria, 11);
  assert.equal(report.piiFieldCount, 1);
  assert.deepEqual(report.piiFieldIds, ['p1_q1_reto']);
  assert.equal(report.humanEditedRatio, 50);
  assert.equal(report.ragIssueCount, 1);
  assert.equal(report.manualVerifiedCount, 2);

  const privacyCriterion = report.criteria.find(
    (c) => c.id === 'comp_p4_privacy'
  );
  assert.equal(privacyCriterion?.automatedStatus, 'atencion');
});
