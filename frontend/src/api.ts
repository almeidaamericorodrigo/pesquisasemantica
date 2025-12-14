// funções para chamar o backend

import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:3333'; // endereço do backend

export async function semanticSearch(q: string) {
  // chama POST /search com query
  const r = await axios.post(`${API_BASE}/search`, { q });
  return r.data;
}
