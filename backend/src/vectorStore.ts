// Implementação simples de um vector-store que armazena em JSON

import fs from 'fs'; // módulo de arquivos do Node
import path from 'path'; // manipular paths de forma cross-platform
import { StoredVector, VectorMeta } from './types'; // importar tipos

const defaultPath = path.resolve(process.env.VECTOR_STORE_PATH || './data/vectors.json'); // caminho do arquivo

// função para carregar o array de vetores do disco
export function loadVectors(filePath = defaultPath): StoredVector[] {
  // se não existir o arquivo, retorna array vazio
  if (!fs.existsSync(filePath)) return [];
  // lê o conteúdo do arquivo
  const raw = fs.readFileSync(filePath, 'utf8');
  // parseia JSON e retorna
  return JSON.parse(raw) as StoredVector[];
}

// função para salvar vetores no disco (substitui todo o arquivo)
export function saveVectors(vectors: StoredVector[], filePath = defaultPath) {
  // garante que a pasta exista
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  // escreve JSON com indentação para facilitar inspeção
  fs.writeFileSync(filePath, JSON.stringify(vectors, null, 2), 'utf8');
}

// utilitário para computar produto interno entre dois vetores
function dot(a: number[], b: number[]) {
  // assume mesmos tamanhos
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}

// utilitário para norma L2
function norm(a: number[]) {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * a[i];
  return Math.sqrt(s);
}

// computa similaridade cosseno entre dois vetores
function cosineSim(a: number[], b: number[]) {
  const d = dot(a, b);
  const na = norm(a);
  const nb = norm(b);
  if (na === 0 || nb === 0) return 0;
  return d / (na * nb);
}

// busca pelos k vetores mais similares à embedding fornecida
export function searchVectors(queryEmbedding: number[], k = 5, filePath = defaultPath) {
  // carrega vetores do disco
  const vectors = loadVectors(filePath);
  // calcula similaridade para cada vetor
  const scored = vectors.map(v => ({ score: cosineSim(queryEmbedding, v.embedding), vector: v }));
  // ordena decrescente por score
  scored.sort((a, b) => b.score - a.score);
  // retorna top k
  return scored.slice(0, k);
}

// adiciona novos vetores (apêndice) e salva
export function addVectors(newVectors: StoredVector[], filePath = defaultPath) {
  // carrega existentes
  const vectors = loadVectors(filePath);
  // concatena
  const merged = vectors.concat(newVectors);
  // salva
  saveVectors(merged, filePath);
}
