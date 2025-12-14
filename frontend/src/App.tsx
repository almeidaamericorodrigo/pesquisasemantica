// App React com UI estilo chatbot: input e botão. Quando o usuário pesquisar, chamamos /search

import React, { useState } from 'react';
import { semanticSearch } from './api';
import './styles.css';

export default function App() {
  // estado do input
  const [query, setQuery] = useState('');
  // resultados retornados do backend
  const [results, setResults] = useState<any[]>([]);
  // loading indicator
  const [loading, setLoading] = useState(false);
  // função chamada quando usuário clica pesquisar
  async function onSearch() {
    if (!query || query.trim() === '') return; // evita pesquisar vazio
    setLoading(true); // mostra loading
    try {
      const resp = await semanticSearch(query); // chama backend
      setResults(resp.results || []); // atualiza resultados
    } catch (err) {
      console.error('Erro na busca', err);
      alert('Erro ao buscar. Veja console.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="chatbot-root">
      <div className="chat-window">
        <div className="header">Pesquisa Semântica de Leis — Câmara Municipal de Sorocaba</div>
        <div className="messages">
          {results.length === 0 ? (
            <div className="empty">Digite um termo e clique em Pesquisar</div>
          ) : (
            results.map((r, idx) => (
              <div key={idx} className="card">
                <div className="score">Score: {r.score.toFixed(3)}</div>
                <div className="title">{r.lawTitle} — {r.article}</div>
                <div className="snippet">{r.snippet}...</div>
                <a className="link" href={r.sharepointUrl} target="_blank" rel="noreferrer">Abrir no SharePoint</a>
              </div>
            ))
          )}
        </div>
        <div className="composer">
          <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Digite palavras-chave ou pergunta sobre a lei" />
          <button onClick={onSearch} disabled={loading}>{loading ? 'Pesquisando...' : 'Pesquisar'}</button>
        </div>
      </div>
    </div>
  );
}
