// Única porta de saída do front: tudo passa pela API do próprio projeto (FastAPI).
export async function pedir(rota, { metodo = 'GET', corpo, token, signal } = {}) {
  const cabecalhos = {};
  if (corpo) cabecalhos['Content-Type'] = 'application/json';
  if (token) cabecalhos['X-Sessao'] = token;
  const resposta = await fetch(rota, { method: metodo, headers: cabecalhos, signal, cache: 'no-store',
    body: corpo ? JSON.stringify(corpo) : undefined });
  const dados = await resposta.json().catch(() => ({}));
  if (!resposta.ok) {
    const d = dados.detail;
    const erro = new Error(typeof d === 'string' ? d : d?.mensagem || `Falha na consulta (HTTP ${resposta.status}).`);
    erro.status = resposta.status;
    erro.detalhe = d;
    throw erro;
  }
  return dados;
}

export function carregarDados(perfil, destino, token, signal) {
  const rota = destino ? '/api/pagina-destino' : '/api/dados-publicos';
  return pedir(`${rota}?perfil=${encodeURIComponent(perfil)}`, { token, signal });
}

export const entrar = (email, senha, perfil) => pedir('/api/login', { metodo: 'POST', corpo: { email, senha, perfil } });
export const criarConta = dados => pedir('/api/contas', { metodo: 'POST', corpo: dados });
export const quemSou = token => pedir('/api/eu', { token });
export const sair = token => pedir('/api/sair', { metodo: 'POST', token });
