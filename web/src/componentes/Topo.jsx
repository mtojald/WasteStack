import { useState } from 'react';
import { dataGeracao } from '../formato.js';

// Cabeçalho fixo: marca, link para a página 2, data dos dados, seletor de perfil e exportação (só gestor).
export default function Topo({ perfil, aoTrocarPerfil, geradoEm, secoes, ativa, irPara }) {
  const [exportado, setExportado] = useState(false);
  const ehGestor = perfil === 'gestor';
  const exportar = () => { setExportado(true); setTimeout(() => window.print(), 60); };

  return (
    <header className="topo">
      <div className="topo-linha">
        <div className="marca">
          <div className="marca-logo" aria-hidden="true"><i /><i /></div>
          <div className="marca-texto">
            <span className="marca-nome">Recife em Dados</span>
            <span className="marca-sub">WasteStack · limpeza urbana · dados públicos</span>
          </div>
        </div>
        <a className="botao-contorno" href="/recife/destino.html">Página 2 · Para onde vai o lixo →</a>
        {geradoEm && <span className="data-geracao so-largo">Dados gerados em {dataGeracao(geradoEm)}</span>}
        <div className="seletor" role="group" aria-label="Perfil de leitura">
          <button type="button" aria-pressed={ehGestor} onClick={() => aoTrocarPerfil('gestor')}>Gestor</button>
          <button type="button" aria-pressed={!ehGestor} onClick={() => aoTrocarPerfil('cidadao')}>Cidadão</button>
        </div>
        {ehGestor && (
          <button type="button" className="botao-exportar" onClick={exportar}>
            {exportado ? 'Relatório gerado ✓' : 'Exportar relatório'}
          </button>
        )}
      </div>
      <nav className="chips so-estreito" aria-label="Blocos da página">
        {secoes.map(([id, rotulo], i) => (
          <a key={id} href={`#${id}`} onClick={irPara(id)} aria-current={ativa === id}>
            <span>{String(i + 1).padStart(2, '0')}</span>{rotulo}
          </a>
        ))}
      </nav>
    </header>
  );
}

export function Indice({ secoes, ativa, irPara }) {
  return (
    <aside className="indice so-largo" aria-label="Índice">
      <span className="indice-titulo">Índice</span>
      {secoes.map(([id, rotulo], i) => (
        <a key={id} href={`#${id}`} onClick={irPara(id)} aria-current={ativa === id}>
          <span>{String(i + 1).padStart(2, '0')}</span><span>{rotulo}</span>
        </a>
      ))}
    </aside>
  );
}
