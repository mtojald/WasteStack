import { dataGeracao } from '../formato.js';
import Logo from './Logo.jsx';

export default function Topo({ usuario, aoSair, destino, gerado }) {
  const gestor = usuario.perfil === 'gestor';
  return <header className="mast">
    <a className="pular" href="#principal">Pular para o conteúdo</a>
    <div className="mast-inner">
      <a className="assinatura" href="/"><Logo className="assinatura-logo" /> Recife em Dados</a>
      <nav aria-label="Páginas" className="abas">
        <a href="/" aria-current={!destino ? 'page' : undefined}>Limpeza urbana</a>
        <a href="/destino" aria-current={destino ? 'page' : undefined}>Descarte e destino</a>
      </nav>
      <div className="ferramentas">
        <p className="usuario" title={gestor ? 'Visão técnica, com fontes e relatório' : 'Visão em linguagem simples'}>
          <span className="usuario-selo">{gestor ? 'Gestor' : 'Cidadão'}</span>
          <span className="usuario-nome">{usuario.apelido}</span>
        </p>
        {gestor && <button className="imprimir" onClick={() => window.print()}>Imprimir</button>}
        <button className="sair" onClick={aoSair}>Sair</button>
      </div>
    </div>
    {gerado && <div className="edicao">WasteStack · Dados públicos do Recife <span>Atualizado em {dataGeracao(gerado)}</span></div>}
  </header>;
}

export function Indice({ secoes }) {
  return <nav className="capitulos" aria-label="Nesta página"><strong>Nesta página</strong>{secoes.map(([id, nome]) =>
    <a key={id} href={'#' + id}>{nome}</a>)}</nav>;
}
