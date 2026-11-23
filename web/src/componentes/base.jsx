import { createContext, useContext } from 'react';

// Perfil escolhido no topo e a referência técnica das figuras (só chega da API para o gestor).
export const Perfil = createContext({ ehGestor: false, figuras: {} });
export const usePerfil = () => useContext(Perfil);

export function CabecalhoBloco({ num, rotulo, titulo, children, ocre = false }) {
  return (
    <div className={`bloco-cab${ocre ? ' bloco-cab--ocre' : ''}`}>
      <span className="bloco-num">{num} — {rotulo}</span>
      <h2>{titulo}</h2>
      {children && <p>{children}</p>}
    </div>
  );
}

// Figura numerada: rótulo "Fig. NN.N", título que afirma, gráfico, nota e fonte técnica (só gestor).
export function Figura({ id, rotulo, titulo, tamanho = 25, compacta = false, areia = false, solto = false, estilo, nota, children }) {
  const { ehGestor, figuras } = usePerfil();
  const fonte = ehGestor ? figuras?.[id]?.fonte_tecnica : null;
  const classes = ['figura', compacta && 'figura--compacta', areia && 'figura--areia'].filter(Boolean).join(' ');
  return (
    <figure className={classes} style={estilo}>
      <span className="fig-rotulo">Fig. {id} · {rotulo}</span>
      {titulo && <h3 className={`fig-titulo fig-titulo--${tamanho}${solto ? ' fig-titulo--solto' : ''}`}>{titulo}</h3>}
      {children}
      {nota && <span className="nota">{nota}</span>}
      {fonte && <span className="fonte-tecnica">Fonte · {fonte}</span>}
    </figure>
  );
}

// Barra simples: trilho + preenchimento proporcional a valor/max.
export function Trilho({ valor, max, cor, altura = 8 }) {
  const largura = max > 0 ? (100 * valor) / max : 0;
  return (
    <div className={`trilho${altura !== 8 ? ` trilho--${altura}` : ''}`}>
      <i style={{ width: `${largura}%`, background: cor }} />
    </div>
  );
}

// Barra empilhada 100%: partes = [{ pct, cor, padrao? }]
export function Empilhada({ partes }) {
  return (
    <div className="empilhada">
      {partes.map((p, i) => <i key={i} style={{ width: `${p.pct}%`, background: p.padrao || p.cor }} />)}
    </div>
  );
}

export function Legenda({ itens }) {
  return (
    <div className="legenda">
      {itens.map((x) => <span key={x.rotulo}><i style={{ background: x.cor }} />{x.rotulo}</span>)}
    </div>
  );
}
