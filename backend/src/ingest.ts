// ingest.ts otimizado para processar apenas PDFs novos ou modificados

import fs from 'fs';
import path from 'path';
import axios from 'axios';
import dotenv from 'dotenv';
import { extractTextFromPdfBuffer, splitIntoArticles, chunksToStoredVectors } from './pdfUtils';
import { addVectors, loadVectors } from './vectorStore';
import { StoredVector } from './types';
import OpenAI from 'openai';

dotenv.config();

// cliente OpenAI
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// função para pegar token Azure AD
async function getAzureToken() {
  const tenant = process.env.AZURE_TENANT_ID;
  const clientId = process.env.AZURE_CLIENT_ID;
  const clientSecret = process.env.AZURE_CLIENT_SECRET;
  const url = https://login.microsoftonline.com/${tenant}/oauth2/v2.0/token;
  const params = new URLSearchParams();
  params.append('client_id', clientId || '');
  params.append('client_secret', clientSecret || '');
  params.append('scope', 'https://graph.microsoft.com/.default');
  params.append('grant_type', 'client_credentials');
  const r = await axios.post(url, params.toString(), { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } });
  return r.data.access_token as string;
}

// função principal
async function runIngest() {
  const token = await getAzureToken();
  const localDir = process.env.INGEST_LOCAL_DIR || './data/pdfs';
  if (!fs.existsSync(localDir)) fs.mkdirSync(localDir, { recursive: true });

  const siteId = process.env.SHAREPOINT_SITE_ID;
  const sitePath = process.env.SHAREPOINT_SITE_PATH || '';
  const listUrl = https://graph.microsoft.com/v1.0/sites/${siteId}/drive/root:${sitePath}:/children;
  const listResp = await axios.get(listUrl, { headers: { Authorization: Bearer ${token} } });
  const items = listResp.data.value as any[];
  const pdfs = items.filter(i => i.file && i.name.toLowerCase().endsWith('.pdf'));

  // carrega vetores existentes para checar se arquivo já processado
  const existingVectors = loadVectors();
  const processedFiles: Record<string, string> = {}; // fileId -> lastModifiedDateTime
  for (const v of existingVectors) {
    processedFiles[v.meta.fileId] = v.meta.lastModifiedDateTime || '';
  }

  const storedVectorsToAdd: StoredVector[] = [];

  for (const file of pdfs) {
    const fileName = file.name;
    const fileId = file.id;
    const lastModified = file.lastModifiedDateTime; // pega data de modificação do SharePoint

    // se já processado e não foi modificado, pula
    if (processedFiles[fileId] && processedFiles[fileId] === lastModified) {
      console.log(${fileName} não mudou desde o último processamento. Pulando.);
      continue;
    }

    // baixa PDF
    const downloadUrl = https://graph.microsoft.com/v1.0/sites/${siteId}/drive/items/${fileId}/content;
    const resp = await axios.get(downloadUrl, { responseType: 'arraybuffer', headers: { Authorization: Bearer ${token} } });
    const buffer = Buffer.from(resp.data);

    // salva localmente
    const outPath = path.join(localDir, fileName);
    fs.writeFileSync(outPath, buffer);

    // extrai texto e divide em artigos
    const text = await extractTextFromPdfBuffer(buffer);
    const chunks = splitIntoArticles(text);
    const partials = chunksToStoredVectors(chunks, fileId, fileName, file['webUrl'] || '');

    // gera embeddings via OpenAI
    for (const p of partials) {
      const inputText = p.meta.text.slice(0, 3000);
      const embedResp = await openai.embeddings.create({ model: 'text-embedding-3-small', input: inputText });
      p.embedding = embedResp.data[0].embedding as number[];
      // salva a data de modificação nos metadados
      p.meta.lastModifiedDateTime = lastModified;
      storedVectorsToAdd.push(p);
    }

    console.log(Processado: ${fileName});
  }

  // salva novos vetores
  addVectors(storedVectorsToAdd);
  console.log('Ingest concluído. Vetores adicionados:', storedVectorsToAdd.length);
}

// se executado diretamente
if (require.main === module) {
  runIngest().catch(err => {
    console.error('Erro no ingest:', err);
    process.exit(1);
  });
}