// arquivo que define tipos TypeScript usados em outros módulos

// define um metadado associado a um vetor indexado
export type VectorMeta = {
  // identificador do arquivo no sharepoint
  fileId: string; // id do arquivo no SharePoint
  // nome do arquivo / título da lei
  fileName: string;
  // URL pública ou link direto para o arquivo no SharePoint
  sharepointUrl: string;
  // se extraímos um artigo, armazenamos o número ou título do artigo
  article?: string;
  // texto do chunk/artigo
  text: string;
  // offset no arquivo (posição aproximada)
  offset?: number;
};

// estrutura armazenada no vector store
export type StoredVector = {
  id: string; // id único do chunk
  embedding: number[]; // vector de floats
  meta: VectorMeta; // metadados
};
