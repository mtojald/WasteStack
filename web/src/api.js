// Única porta de entrada dos dados da página: a API do FastAPI (app/servidor.py).
// /api/dados-publicos entrega o resumo gerado pelo notebook 28 (data/gold/dados_publicos_resumo.json).
// O perfil gestor recebe também a referência técnica (notebooks e tabelas de cada figura).

export async function carregarDados(perfil) {
  const resposta = await fetch(`/api/dados-publicos?perfil=${encodeURIComponent(perfil)}`);
  if (!resposta.ok) {
    let detalhe = '';
    try { detalhe = (await resposta.json()).detail || ''; } catch { /* resposta sem JSON */ }
    throw new Error(detalhe || `A API respondeu ${resposta.status}.`);
  }
  return resposta.json();
}
