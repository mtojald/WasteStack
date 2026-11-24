import { useState } from 'react';
import Abertura from '../componentes/Abertura.jsx';
import { br, pct } from '../formato.js';

export const secoesDestino = [['buscar','Guia de descarte'], ['caminho','Destino do lixo'], ['mapa','Mapa de bairros'],
  ['chamados','Central 156'], ['documentacao','Fontes e limites']];

function Fontes({ ids, fontes }) {
  return <small>{fontes.filter(f => ids.includes(f.id)).map(f => <a key={f.id} href={f.url}>{f.veiculo} · {f.id} </a>)}</small>;
}

function EscolherBairro({ bairros, valor, mudar, todos }) {
  return <label>Bairro<select value={valor} onChange={e => mudar(e.target.value)}>
    <option value="">{todos ? 'Todos os bairros' : 'Selecione um bairro'}</option>
    {bairros.map(b => <option key={b.codigo} value={b.codigo}>{b.nome}</option>)}</select></label>;
}

function Guia({ dados, bairros }) {
  const [ordem, escolher] = useState(dados.destino[0]?.ordem);
  const [codigo, selecionar] = useState('');
  const bairro = bairros.find(b => b.codigo === codigo);
  const item = dados.destino.find(d => d.ordem === ordem);
  if (!item) return <p>O guia de materiais está vazio.</p>;
  const locais = dados.locais?.filter(p => p.materiais.includes(item.material) && (!bairro || p.bairro === bairro.nome));
  return <section id="buscar"><p className="rubrica">Guia de descarte</p><h2>O que você quer descartar?</h2>
    <div className="ficha"><div className="campos"><label>Tipo de resíduo<select value={ordem} onChange={e => escolher(e.target.value)}>
      {dados.destino.map(d => <option key={d.ordem} value={d.ordem}>{d.tipo}</option>)}</select></label>
      <EscolherBairro bairros={bairros} valor={codigo} mudar={selecionar} todos/></div>
      <div aria-live="polite"><h3>{item.onde_entregar}</h3><p>{item.destino}</p><Fontes ids={item.fontes} fontes={dados.fontes}/>
      {item.material && (locais == null ? <p>Cadastro de endereços indisponível.</p> : locais.length ? <details key={ordem + codigo}>
        <summary>{locais.length} locais cadastrados · ver endereços</summary>{locais.map(p => <article key={p.id}>
          <h4>{p.nome}</h4><p>{p.endereco} · {p.bairro}</p><small>{p.situacao} · Horário {p.horario} · {p.fonte}</small></article>)}</details>
        : <p>Nenhum ponto cadastrado para este material{bairro && ' em ' + bairro.nome}.</p>)}
      {!item.material && <p>Consulte a orientação de entrega acima. O cadastro não associa endereços a este tipo de coleta.</p>}
      </div></div></section>;
}

function Mapa({ dados, bairros }) {
  const [codigo, selecionar] = useState('');
  const b = bairros.find(x => x.codigo === codigo);
  const cobertura = dados.longe.cobertura_a_pe;
  return <section id="mapa"><p className="rubrica">Cobertura</p><h2>Pontos de descarte por bairro</h2>
    <div className="atlas"><svg viewBox={`-2 -2 ${dados.mapa.w+4} ${dados.mapa.h+4}`} role="img" aria-label="Cobertura do cadastro por bairro">
      {bairros.map(x => <path key={x.codigo} d={x.d} onClick={() => selecionar(x.codigo)} fill={x.codigo === codigo ? '#963c20' : x.pontos ? '#83a99b' : '#eed9c4'}>
        <title>{x.nome} · {x.pontos} pontos</title></path>)}
      {dados.mapa.pontos.map((p,i) => <circle key={i} cx={p.x} cy={p.y} r="1.6" fill="#193a31" pointerEvents="none"/>)}
    </svg><div><EscolherBairro bairros={bairros} valor={codigo} mudar={selecionar}/>
      <p aria-live="polite">{b ? `${b.nome} · RPA ${b.rpa} · ${br(b.pontos)} pontos cadastrados · ${br(b.populacao)} moradores.` : 'Selecione um bairro no mapa ou na lista.'}</p>
      <p className="legenda"><i/> Com ponto <i/> Sem ponto</p><small>Os círculos indicam locais com coordenadas.</small>
      <p>{cobertura ? `${pct(cobertura.pct_coberta)} da população coberta. Método: ${cobertura.metodo}.` : 'A distância a pé ainda não foi calculada. Um ponto em outro bairro pode ficar mais perto.'}</p></div></div>
    <details><summary>Cobertura por região político-administrativa</summary>
      <div className="tabela-scroll"><table><thead><tr><th>RPA</th><th>Pontos</th><th>Moradores</th><th>Pontos por dez mil</th></tr></thead>
      <tbody>{dados.longe.por_rpa.map(r => <tr key={r.rpa}><th scope="row">{r.rpa} · {r.nome}</th><td>{br(r.pontos)}</td>
        <td>{br(r.populacao)}</td><td>{br(r.pontos_10k,1)}</td></tr>)}</tbody></table></div></details></section>;
}

export default function Destino({ dados, indice }) {
  const bairros = [...dados.mapa.bairros].sort((a,b) => a.nome.localeCompare(b.nome,'pt-BR'));
  const l = dados.longe;
  const [situacao, filtrar] = useState('');
  const rotulos = { confirmado: 'Confirmado', provavel: 'Provável', nao_encontrado: 'Não encontrado' };
  const destinos = dados.destino.filter(d => !situacao || d.situacao_destino === situacao);
  return <><Abertura tema="Descarte e destino" titulo={<>Onde descartar o lixo, <em>e para onde ele vai?</em></>}
    descricao="Consulte seu bairro e o tipo de resíduo. Acompanhe o caminho da coleta e veja onde há lacunas no cadastro da cidade."
    acoes={[[ '#buscar','Buscar por bairro e material ↓'], ['#caminho','Ver o destino do lixo ↓']]}
    destaque="Cadastro de pontos públicos" valor={`${br(l.bairros_sem_ponto)} de ${br(l.bairros_total)}`}
    legenda="bairros sem um ponto identificado no cadastro." periodo={`${br(l.populacao_sem_ponto)} moradores nesses bairros.`} />
    {indice}<div className="destino-secoes"><Guia dados={dados} bairros={bairros}/>
    <section id="caminho"><p className="rubrica">Destinos</p><h2>O lixo segue caminhos diferentes</h2>
      <label>Situação do destino<select value={situacao} onChange={e => filtrar(e.target.value)}>
        <option value="">Todas as situações</option>{[...new Set(dados.destino.map(d => d.situacao_destino))].map(s =>
          <option key={s} value={s}>{rotulos[s] || s}</option>)}</select></label>
      {destinos.map(d => <details key={d.ordem}><summary>{d.tipo}</summary><p><b>Entrega</b> · {d.onde_entregar}</p>
        <p><b>Destino · {rotulos[d.situacao_destino] || d.situacao_destino}</b> · {d.destino}</p><p>{d.observacao}</p><Fontes ids={d.fontes} fontes={dados.fontes}/></details>)}
      <details><summary>Programas e outras formas de entrega</summary>{dados.programas.lista.map(p => <article key={p.programa}><h3>{p.programa}</h3>
        <p>{p.o_que_recebe} · {p.recompensa}</p><p>{p.situacao_no_mapa}</p><Fontes ids={p.fontes} fontes={dados.fontes}/></article>)}</details></section>
    <Mapa dados={dados} bairros={bairros}/>
    <section id="chamados"><p className="rubrica">Central 156 · {dados.periodo_156}</p><h2>Quais pedidos chegam à Central 156?</h2>
      {dados.leitura_156.categorias.map(c => <details key={c.ordem}><summary>{c.rotulo} · {br(c.pedidos)} pedidos</summary>
        <p>{c.leitura}</p><p>{br(c.por_10k,1)} pedidos por dez mil moradores na cidade.</p><ul>{c.por_rpa_10k.map(r => <li key={r.rpa}>RPA {r.rpa} · {br(r.valor,1)} por dez mil</li>)}</ul></details>)}
      <details><summary>Relações entre os indicadores por bairro</summary><p>Correlação de postos nos {br(dados.leitura_156.bairros_na_correlacao)} bairros
        com pelo menos {br(dados.leitura_156.pop_minima)} moradores.</p>{dados.leitura_156.correlacoes.map(c =>
          <p key={c.par}>{c.par} · {c.r == null ? 'Sem estimativa' : br(c.r,2)} · {c.forca}</p>)}</details></section>
    <section id="documentacao"><p className="rubrica">Documentação</p><h2>Fontes, iniciativas e limites</h2>
      <details><summary>Indicadores das fontes externas</summary>{Object.values(dados.fatos).map(f => <article key={f.id}>
        <h4>{f.texto}</h4><p>{br(f.valor,Number.isInteger(f.valor) ? 0 : 2)} {f.unidade} · {f.referencia}</p><Fontes ids={[f.fonte]} fontes={dados.fontes}/></article>)}</details>
      <details><summary>Iniciativas no Recife e em outras cidades</summary>{Object.values(dados.iniciativas).map(i => <article key={i.id}><h4>{i.nome}</h4>
        <p>{i.o_que_faz}</p><p>{i.numeros} · {i.situacao}</p><Fontes ids={i.fontes} fontes={dados.fontes}/></article>)}
        {dados.cidades.map(c => <article key={c.ordem}><h4>{c.cidade} · {c.referencia}</h4><p>{c.o_que_faz}</p><Fontes ids={c.fontes} fontes={dados.fontes}/></article>)}</details>
      <details><summary>Dados que ainda faltam</summary>{dados.lacunas.map(i => <p key={i.ordem}><b>{i.dado}</b> · {i.quem_tem} · {i.como_pedir}</p>)}</details>
      <details><summary>Fontes consultadas</summary><ul>{dados.fontes.map(f => <li key={f.id}><a href={f.url}>{f.titulo}</a> · {f.veiculo} · {f.acessado_em}</li>)}</ul></details>
      {l.so_gestor && <details><summary>Bairros sem ponto com mais pedidos de remoção de entulho</summary>
        {l.so_gestor.sem_ponto_mais_entulho.map(b => <p key={b.bairro}>{b.bairro} · {br(b.entulho_10k,1)} pedidos por dez mil moradores</p>)}</details>}
      {dados.so_gestor && <details><summary>Referência técnica</summary><p>{dados.so_gestor.fonte_tecnica}</p><p>{dados.tecnico.so_gestor?.arquivo}</p></details>}</section></div></>;
}
