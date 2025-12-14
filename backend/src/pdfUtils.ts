// utilitários para extrair texto de PDFs e dividir em artigos/chunks

import fs from 'fs'; // ler/escrever arquivos
import pdfParse from 'pdf-parse'; // biblioteca para extrair texto de PDF
import { VectorMeta, StoredVector } from './types'; // tipos
import crypto from 'crypto';

// função que gera um id único para um chunk
function genId() {
  return crypto.randomBytes(8).toString('hex');
}

// extrai texto de um buffer de PDF
export async function extractTextFromPdfBuffer(buffer: Buffer) {
  // chama pdf-parse que retorna objeto com text
  const data = await pdfParse(buffer as any);
  return data.text as string;
}

// tenta separar por artigos usando regex (tenta várias formas comuns)
export function splitIntoArticles(fullText: string) {
  // regex para detectar 'Art. 1º', 'Artigo 1', 'Art. 1' (captura o marcador)
  const regex = /(Art(?:\.|igo)?\s+\d+[º\ª]?)/gi;
  // encontra todas as posições de matches
  const parts: { header?: string; text: string }[] = [];
  let lastIndex = 0;
  let lastHeader = 'Preâmbulo';
  // percorre matches
  const matches = Array.from(fullText.matchAll(regex));
  if (matches.length === 0) {
    // se não achar artigos, retorna todo o texto como um único chunk
    return [{ header: 'Texto completo', text: fullText }];
  }
  for (let i = 0; i < matches.length; i++) {
    const m = matches[i];
    const index = m.index || 0;
    // texto entre lastIndex e index é o conteúdo do artigo anterior
    if (index > lastIndex) {
      const text = fullText.slice(lastIndex, index).trim();
      if (text.length > 0) parts.push({ header: lastHeader, text });
    }
    // atualiza lastHeader e lastIndex para o próximo
    lastHeader = m[0];
    lastIndex = index + m[0].length;
  }
  // resto do documento
  const remaining = fullText.slice(lastIndex).trim();
  if (remaining.length > 0) parts.push({ header: lastHeader, text: remaining });
  return parts;
}

// transforma artigos/chunks em StoredVector prontos para computar embeddings (mas sem embedding para economizar)
export function chunksToStoredVectors(chunks: { header?: string; text: string }[], fileId: string, fileName: string, sharepointUrl: string) {
  const result: StoredVector[] = [];
  let offset = 0;
  for (const c of chunks) {
    const id = genId();
    const meta: VectorMeta = {
      fileId,
      fileName,
      sharepointUrl,
      article: c.header,
      text: c.text,
      offset,
    };
    // cria objeto com array de 0 embedding — será substituído quando gerar embeddings
    const stored: StoredVector = { id, embedding: [], meta };
    result.push(stored);
    offset += c.text.length;
  }
  return result;
}
