import test from 'node:test';
import assert from 'node:assert/strict';
import { RAG_CHUNKS } from '../data/guideData.ts';
import {
  buildAttachedDocument,
  chunkDocumentText,
  retrieveCombinedChunks,
} from './customRag.ts';

test('chunkDocumentText splits long normative text into overlapping chunks with metadata', () => {
  const paragraph =
    '[Pág. 1] La Resolución Exenta establece que todo algoritmo de preevaluación de subsidios debe mantener revisión humana obligatoria y resguardo de datos personales conforme a la Ley 21.719. ';
  const longText = Array.from({ length: 10 }, () => paragraph).join('\n\n');

  const chunks = chunkDocumentText(
    'doc_res',
    'resolucion-subsidios.pdf',
    longText,
    600,
    100
  );

  assert.ok(chunks.length >= 2);
  assert.equal(chunks[0].docName, 'resolucion-subsidios.pdf');
  assert.equal(chunks[0].title, 'Doc. adjunto: resolucion-subsidios.pdf');
  assert.ok(chunks[0].pageRef.includes('Pág. 1'));
  assert.ok(chunks[0].keywords.length > 0);
});

test('buildAttachedDocument detects PII count inside uploaded text', () => {
  const doc = buildAttachedDocument(
    'doc_pii',
    'minuta.txt',
    'texto',
    'Contacto: analista@minvu.gob.cl, RUT 12.345.678-9.'
  );
  assert.equal(doc.piiCount, 2);
  assert.equal(doc.chunkCount, 1);
});

test('retrieveCombinedChunks cross-retrieves CEPAL guide chunks and custom document chunks', () => {
  const doc = buildAttachedDocument(
    'doc_bases',
    'bases-tecnicas.txt',
    'texto',
    'Las bases de licitación exigen auditoría de sesgos territoriales, trazabilidad de fuentes y prohibición de entrenar con datos personales sin DPIA.'
  );

  const combined = retrieveCombinedChunks(
    '¿Qué exige nuestra licitación respecto a DPIA y sesgos según la guía?',
    RAG_CHUNKS,
    doc.chunks,
    4
  );

  assert.ok(combined.guideChunks.length > 0);
  assert.ok(
    combined.guideChunks.some((c) => c.stepNumber === 4),
    'Should include Paso 4 guide chunk'
  );
  assert.equal(combined.customChunks.length, 1);
  assert.equal(combined.customChunks[0].docName, 'bases-tecnicas.txt');
});
