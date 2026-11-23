import { useState } from 'react';
import { CabecalhoBloco, Figura } from '../componentes/base.jsx';
import MapaRpa, { corDaMedida } from '../componentes/MapaRpa.jsx';
import { br, pct, rpas, umEmCada } from '../formato.js';
import { BARRO_500, BARRO_900, RAMPA } from '../cores.js';

// 05 · Território: drenagem por RPA no mapa (uma medida por vez) e as lacunas do serviço planejado.
export default function Territorio({ x, mapa }) {
  const { t } = x;
  const porRpa = t.coleta.drenagem_por_rpa;
  const totalFila = t.morros.regime_prioridade.totais.fila;
  const medidas = [
    { chave: 'pedidos_localizados', rotulo: 'Pedidos localizados', formatar: (v) => br(Math.round(v)),
      desc: 'Pedidos de drenagem localizados no mapa. São frações: um pedido é repartido pela rua.' },
    { chave: 'pct_nao_atendido', rotulo: '% não atendidos', formatar: (v) => pct(v), desc: '% dos pedidos de drenagem que não foram atendidos.' },
    { chave: 'pct_sem_drenagem', rotulo: '% sem drenagem cadastrada', formatar: (v) => pct(v), desc: '% dos hexágonos urbanos sem rede de drenagem no cadastro.' },
    { chave: 'pct_em_hex_sem_tubulacao', rotulo: '% em área sem tubulação', formatar: (v) => pct(v), desc: '% dos pedidos que caíram em hexágono sem tubulação cadastrada.' },
    { chave: 'fila', rotulo: 'Fila de prioridade', formatar: (v) => String(v), desc: `Itens na fila de prioridade do motor (de ${totalFila}).` },
  ];
  const [medida, setMedida] = useState(medidas.findIndex((m) => m.chave === 'pct_sem_drenagem'));
  const [selecionada, setSelecionada] = useState(x.rpaLacuna.rpa);
  const m = medidas[medida];
  const valores = Object.fromEntries(porRpa.map((r) => [r.rpa, r[m.chave]]));
  const cor = corDaMedida(valores);
  const sel = porRpa.find((r) => r.rpa === selecionada) || porRpa[0];
  const lista = Object.values(valores);

  const lacunaRede = rpas([x.rpaLacuna.rpa]);
  const lacunaAtendimento = rpas(x.rpasAtendimento);
  const plano = t.territorio.plano;
  const co = t.coleta;
  const d = t.descarte;
  const anoCis = (co.periodo.match(/CIS:\s*(\d{4})/) || [])[1];
  const lacunas = [
    { base: 'Faces de quadra · plano de limpeza', itens: Object.entries(plano).map(([rotulo, v]) => [rotulo, v, pct(v)]) },
    { base: 'Demandas do 156', itens: [['Abertas em dia sem coleta (dias alternados)', co.pct_dia_sem_coleta, pct(co.pct_dia_sem_coleta)]] },
    { base: `Hexágonos de ~${x.hexKm2} km²`, itens: [
      ['Sem coleta seletiva cadastrada (hexágonos com vias)', co.pct_sem_seletiva, pct(co.pct_sem_seletiva)],
      ['Longe de qualquer ponto de descarte', (100 * d.desertos) / d.hexagonos, `${br(d.desertos)} de ${br(d.hexagonos)}`]] },
    { base: `Comunidades de Interesse Social${anoCis ? ` · ${anoCis}` : ''}`, itens: [
      ['Com déficit de coleta de lixo', (100 * co.cis_deficit) / co.cis, `${br(co.cis_deficit)} de ${br(co.cis)}`]] },
  ];

  return (
    <section id="territorio" className="bloco">
      <CabecalhoBloco num="05" rotulo="Território e RPAs" titulo="Onde a cidade não é atendida?">
        Duas lacunas diferentes: a {lacunaRede} tem a maior proporção de áreas sem rede cadastrada.
        {' '}{x.rpasAtendimento.length > 1 ? 'Nas' : 'Na'} {lacunaAtendimento}, é maior a proporção de pedidos sem atendimento.
        {' '}E, no plano oficial, {umEmCada(plano['Sem galeria registrada'])} faces de quadra não têm galeria registrada.
      </CabecalhoBloco>

      <Figura id="05.1" rotulo="Drenagem por RPA"
        titulo={`${lacunaRede} tem mais lacunas no cadastro da rede; ${lacunaAtendimento}, no atendimento`}
        nota="Passe o mouse ou toque numa RPA para ver os bairros e as cinco medidas. Pedidos localizados são frações (pedido repartido pela rua).">
        <div className="medidas" role="group" aria-label="Medida mostrada no mapa">
          {medidas.map((x2, i) => (
            <button key={x2.chave} type="button" aria-pressed={i === medida} onClick={() => setMedida(i)}>{x2.rotulo}</button>
          ))}
        </div>
        <span className="fig-sub">{m.desc}</span>
        <div className="mapa-grade">
          <MapaRpa mapa={mapa} valores={valores} formatar={m.formatar} selecionada={selecionada}
            aoSelecionar={setSelecionada} descricao={`Mapa do Recife por RPA: ${m.rotulo}`} />
          <div className="mapa-lado">
            <div className="mapa-lista">
              {porRpa.map((r) => (
                <button key={r.rpa} type="button" aria-pressed={r.rpa === selecionada}
                  onMouseEnter={() => setSelecionada(r.rpa)} onClick={() => setSelecionada(r.rpa)}>
                  <i style={{ background: cor(r[m.chave]) }} />
                  <span><span className="mono">RPA {r.rpa}</span> · {r.nome}</span>
                  <span className="mono">{m.formatar(r[m.chave])}</span>
                </button>
              ))}
            </div>
            <div className="mapa-legenda">
              <span className="mono">{m.formatar(Math.min(...lista))}</span>
              <div>{RAMPA.map((c) => <i key={c} style={{ background: c }} />)}</div>
              <span className="mono">{m.formatar(Math.max(...lista))}</span>
              <span>· do menor ao maior desta medida</span>
            </div>
            <div className="mapa-detalhe">
              <span className="mapa-detalhe-titulo">RPA {sel.rpa} · {sel.nome}</span>
              <div>
                {medidas.map((x2, i) => (
                  <span key={x2.chave} className="mapa-detalhe-linha" style={{ fontWeight: i === medida ? 700 : 400 }}>
                    <span>{x2.rotulo}</span><span className="mono">{x2.formatar(sel[x2.chave])}</span>
                  </span>
                ))}
              </div>
              <span className="mapa-bairros-lista"><b>{sel.bairros.length} bairros:</b> {sel.bairros.join(', ')}.</span>
            </div>
          </div>
        </div>
      </Figura>

      <Figura id="05.2" rotulo="Lacunas de serviço" titulo="Onde o serviço planejado não chega" estilo={{ gap: 18 }}>
        <span className="fig-sub" style={{ marginTop: -8 }}>Agrupadas pela base de cálculo. Compare barras só dentro do mesmo grupo.</span>
        <div className="lacunas">
          {lacunas.map((g) => (
            <div key={g.base} className="lacunas-grupo">
              <span className="lacunas-base">{g.base}</span>
              {g.itens.map(([rotulo, v, texto]) => (
                <div key={rotulo} className="lacunas-item">
                  <span>{rotulo}</span><span className="mono">{texto}</span>
                  <div className="trilho"><i style={{ width: `${v}%`, background: v >= 50 ? BARRO_900 : BARRO_500 }} /></div>
                </div>
              ))}
            </div>
          ))}
        </div>
      </Figura>
    </section>
  );
}
