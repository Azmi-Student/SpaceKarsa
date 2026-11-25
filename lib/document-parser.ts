import { extractText, getDocumentProxy } from "unpdf";

export interface ParsedPage {
  pageNumber: number;
  text: string;
}

export interface TextChunk {
  pageNumber: number;
  contentText: string;
}

const MAX_CHUNK_CHARS = 1200;

function normalizeText(raw: string): string {
  return raw
    .replace(/\u0000/g, "")
    .replace(/[ \t\f\v]+/g, " ")
    .replace(/ ?\n ?/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export async function extractPdfPages(data: Uint8Array): Promise<ParsedPage[]> {
  const pdf = await getDocumentProxy(new Uint8Array(data));
  const { text } = await extractText(pdf, { mergePages: false });

  return text.map((pageText, index) => ({
    pageNumber: index + 1,
    text: normalizeText(pageText),
  }));
}

export function extractPlainTextPages(data: Uint8Array): ParsedPage[] {
  const text = normalizeText(new TextDecoder("utf-8").decode(data));
  return [{ pageNumber: 1, text }];
}

function splitLongParagraph(paragraph: string): string[] {
  const parts: string[] = [];
  let rest = paragraph;

  while (rest.length > MAX_CHUNK_CHARS) {
    const slice = rest.slice(0, MAX_CHUNK_CHARS);
    const breakAt = Math.max(
      slice.lastIndexOf(". "),
      slice.lastIndexOf("\n"),
      slice.lastIndexOf(" "),
    );
    const cut = breakAt > MAX_CHUNK_CHARS / 2 ? breakAt + 1 : MAX_CHUNK_CHARS;
    parts.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }

  if (rest) {
    parts.push(rest);
  }

  return parts;
}

export function chunkPages(pages: ParsedPage[]): TextChunk[] {
  const chunks: TextChunk[] = [];

  for (const page of pages) {
    if (!page.text) continue;

    let buffer = "";
    const flush = () => {
      const content = buffer.trim();
      if (content) {
        chunks.push({ pageNumber: page.pageNumber, contentText: content });
      }
      buffer = "";
    };

    const paragraphs = page.text
      .split(/\n{2,}/)
      .flatMap((paragraph) =>
        paragraph.length > MAX_CHUNK_CHARS
          ? splitLongParagraph(paragraph)
          : [paragraph],
      );

    for (const paragraph of paragraphs) {
      if (buffer && buffer.length + paragraph.length + 2 > MAX_CHUNK_CHARS) {
        flush();
      }
      buffer = buffer ? `${buffer}\n\n${paragraph}` : paragraph;
    }
    flush();
  }

  return chunks;
}
