import type { RagChunk } from '../data/guideData.js';
import { retrieveRelevantChunks, tokenize } from './rag.js';
import { detectPotentialPII } from './selfCompliance.js';

export interface CustomRagChunk {
  id: string;
  docId: string;
  docName: string;
  title: string;
  pageRef: string;
  content: string;
  keywords: string[];
}

export interface AttachedDocument {
  id: string;
  name: string;
  sourceKind: 'pdf' | 'texto' | 'pegado';
  charCount: number;
  chunkCount: number;
  piiCount: number;
  chunks: CustomRagChunk[];
  addedAt: string;
}

/**
 * Splits user-supplied document text (PDF, TXT, MD, CSV, JSON, or pasted text)
 * into overlapping chunks ready for client-side cross-RAG retrieval.
 */
export function chunkDocumentText(
  docId: string,
  docName: string,
  rawText: string,
  maxChars = 900,
  overlapChars = 140
): CustomRagChunk[] {
  const normalized = rawText
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  if (!normalized) return [];

  const chunks: CustomRagChunk[] = [];
  let cursor = 0;
  let sectionIndex = 1;

  while (cursor < normalized.length) {
    let end = Math.min(cursor + maxChars, normalized.length);

    if (end < normalized.length) {
      const slice = normalized.slice(cursor, end);
      const lastBreak = Math.max(
        slice.lastIndexOf('\n\n'),
        slice.lastIndexOf('. '),
        slice.lastIndexOf('\n')
      );
      if (lastBreak > Math.floor(maxChars * 0.45)) {
        end = cursor + lastBreak + 1;
      }
    }

    const content = normalized.slice(cursor, end).trim();
    if (content.length > 0) {
      const pageMatches = content.match(/\[Pág\.\s*(\d+)\]/g);
      const pageRef =
        pageMatches && pageMatches.length > 0
          ? pageMatches[0].replace('[', '').replace(']', '')
          : `Sección ${sectionIndex}`;

      const tokens = Array.from(new Set(tokenize(content))).slice(0, 14);
      chunks.push({
        id: `${docId}_sec_${sectionIndex}`,
        docId,
        docName,
        title: `Doc. adjunto: ${docName}`,
        pageRef,
        content,
        keywords: tokens,
      });
      sectionIndex += 1;
    }

    if (end >= normalized.length) break;
    const nextCursor = Math.max(cursor + 1, end - overlapChars);
    cursor = nextCursor;
  }

  return chunks;
}

export function buildAttachedDocument(
  docId: string,
  name: string,
  sourceKind: AttachedDocument['sourceKind'],
  rawText: string
): AttachedDocument {
  const cleanName = name.trim() || 'Documento institucional';
  const chunks = chunkDocumentText(docId, cleanName, rawText);
  const piiCount = detectPotentialPII(rawText).reduce(
    (sum, item) => sum + item.matches.length,
    0
  );

  return {
    id: docId,
    name: cleanName,
    sourceKind,
    charCount: rawText.trim().length,
    chunkCount: chunks.length,
    piiCount,
    chunks,
    addedAt: new Date().toISOString(),
  };
}

/**
 * Retrieves top relevant chunks from custom attached documents using normalized Spanish matching.
 */
export function retrieveCustomChunks(
  query: string,
  customChunks: CustomRagChunk[],
  topK = 3
): CustomRagChunk[] {
  if (customChunks.length === 0) return [];
  const queryTokens = tokenize(query);

  const scored = customChunks.map((chunk, idx) => {
    if (queryTokens.length === 0) {
      return { chunk, score: idx === 0 ? 1 : 0.2 };
    }
    const contentTokens = new Set(tokenize(chunk.content));
    const titleTokens = new Set(tokenize(chunk.docName));
    let score = 0;

    for (const qt of queryTokens) {
      if (titleTokens.has(qt)) score += 2.5;
      if (chunk.keywords.includes(qt)) score += 2;
      if (contentTokens.has(qt)) score += 1.5;
    }

    return { chunk, score };
  });

  scored.sort((a, b) => b.score - a.score);
  const positive = scored.filter((s) => s.score > 0).slice(0, topK);

  if (positive.length > 0) {
    return positive.map((s) => s.chunk);
  }
  // If user asks a broad cross-check question ("cruzar documento", "revisar bases"), include first chunks
  return customChunks.slice(0, Math.min(topK, customChunks.length));
}

export interface CombinedRagContext {
  guideChunks: RagChunk[];
  customChunks: CustomRagChunk[];
}

export function retrieveCombinedChunks(
  query: string,
  guideChunks: RagChunk[],
  customChunks: CustomRagChunk[],
  activeStepNumber?: number,
  maxGuide = 4,
  maxCustom = 3
): CombinedRagContext {
  const guideHits = retrieveRelevantChunks(
    query,
    guideChunks,
    maxGuide,
    activeStepNumber
  ).map((r) => r.chunk);

  const customHits = retrieveCustomChunks(query, customChunks, maxCustom);

  return {
    guideChunks: guideHits,
    customChunks: customHits,
  };
}
