// Sessão de login guardada no navegador (token da API + nome e perfil). O armazenamento é opcional:
// se o navegador bloquear, a pessoa continua entrando, só precisa entrar de novo ao recarregar.
const CHAVE = 'wastestack-sessao';
const CHAVE_PERFIL = 'wastestack-ultimo-perfil';

export function lerSessao() {
  try {
    const s = JSON.parse(localStorage.getItem(CHAVE));
    return s?.token && s?.usuario?.perfil ? s : null;
  } catch { return null; }
}

export function guardarSessao(s) {
  try { localStorage.setItem(CHAVE, JSON.stringify(s)); localStorage.setItem(CHAVE_PERFIL, s.usuario.perfil); } catch { /* opcional */ }
}

export function apagarSessao() {
  try { localStorage.removeItem(CHAVE); } catch { /* opcional */ }
}

export function ultimoPerfil() {
  try { return localStorage.getItem(CHAVE_PERFIL) === 'gestor' ? 'gestor' : 'cidadao'; } catch { return 'cidadao'; }
}
