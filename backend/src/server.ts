// Servidor Express que expõe rota /search para o frontend

import express from 'express';
import dotenv from 'dotenv';
import bodyParser from 'body-parser';
import OpenAI from 'openai';
import { searchVectors } from './vectorStore';

dotenv.config(); // carrega .env

const app = express(); // instancia do express
app.use(bodyParser.json()); // middleware para parse de JSON

// cliente OpenAI
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// rota health-check simples
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

// endpoint de busca semântica
app.post('/search', async (req, res) => {
  try {
    // recupera termo do corpo
    const { q } = req.body as { q: string };
    if (!q || q.trim().length === 0) return res.status(400).json({ error: 'Query vazia' });

    // gera embedding para a query usando OpenAI
    const embedResp = await openai.embeddings.create({ model: 'text-embedding-3-small', input: q });
    const qEmb = embedResp.data[0].embedding as number[];

    // busca no vector store
    const hits = searchVectors(qEmb, 8);

    // transforma resultado para enviar ao frontend
    const results = hits.map(h => ({
      score: h.score,
      snippet: h.vector.meta.text.slice(0, 800),
      article: h.vector.meta.article,
      lawTitle: h.vector.meta.fileName,
      sharepointUrl: h.vector.meta.sharepointUrl,
    }));

    // responde JSON com hits
    return res.json({ query: q, results });
  } catch (err: any) {
    console.error('Erro em /search', err?.message || err);
    return res.status(500).json({ error: 'Erro interno' });
  }
});

// inicializa servidor na porta especificada
const PORT = Number(process.env.PORT || 3333);
app.listen(PORT, () => {
  console.log(`Server rodando na porta ${PORT}`);
});
