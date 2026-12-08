import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export async function extractTextFromBrowserFile(file: File): Promise<{
  text: string;
  sourceKind: 'pdf' | 'texto';
}> {
  const lower = file.name.toLowerCase();

  if (lower.endsWith('.pdf') || file.type === 'application/pdf') {
    const buffer = await file.arrayBuffer();
    const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer) });
    const pdf = await loadingTask.promise;

    const pages: string[] = [];
    const maxPages = Math.min(pdf.numPages, 60);
    for (let pageNum = 1; pageNum <= maxPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const textContent = await page.getTextContent();
      const pageText = textContent.items
        .map((item) => ('str' in item ? item.str : ''))
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim();
      if (pageText) {
        pages.push(`[Pág. ${pageNum}] ${pageText}`);
      }
    }

    return {
      text: pages.join('\n\n'),
      sourceKind: 'pdf',
    };
  }

  const text = await file.text();
  return {
    text,
    sourceKind: 'texto',
  };
}
