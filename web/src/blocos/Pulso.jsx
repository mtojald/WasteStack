import { br, dataCurta, milhoes, pct, rpas, umEmCada } from '../formato.js';
import { BARRO_500, BARRO_700, BARRO_900, MANGUE_700, REFERENCIA, TINTA } from '../cores.js';

// 01 · Abertura: o valor do orçamento, a espera da drenagem, quatro números e o resumo em três frases.
export default function Pulso({ x, irPara }) {
  const { t } = x;
  const c = t.central156;
  const terr = t.territorio;
  const orc = t.orcamento;
  const fila = c.fila_drenagem;
  const med = c.mediana_dias;
  const valorMi = milhoes(orc.limpeza_valor);
  const porMorador = br(orc.por_morador);
  const [minDemais, maxDemais] = x.demaisSemRede;
  const artigoAtendimento = x.rpasAtendimento.length > 1 ? 'as' : 'a';

  const kpis = [
    { valor: `${br(med.drenagem)} dias`, cor: BARRO_900, rotulo: 'mediana para atender um pedido de drenagem',
      sub: `${x.vezesDrenagem}× o lixo (${br(med.lixo)} dias)` },
    { valor: br(x.filaTotal), cor: BARRO_700, rotulo: 'pedidos de drenagem na fila',
      sub: `${br(fila.parados)} (${br(x.pctParados)}%) parados desde ${x.anosParados}` },
    { valor: pct(c.pct_recorrencia), cor: TINTA, rotulo: `dos chamados de ${c.teste.rotulo} em ruas reincidentes`,
      sub: `${c.ruas_20_meses} ruas com chamado em 20+ dos ${c.meses_historico} meses` },
    { valor: `${br(x.rpaLacuna.pct_sem_drenagem)}%`, cor: TINTA, rotulo: `dos hexágonos urbanos da RPA ${x.rpaLacuna.rpa} sem drenagem cadastrada`,
      sub: `nas demais RPAs, de ${pct(minDemais)} a ${pct(maxDemais)}` },
  ];

  const resumo = [
    { n: '1', ir: 'orcamento', link: '→ 02 Orçamento',
      t: `A cidade previu R$ ${valorMi} mi para a limpeza em ${orc.ano}, cerca de R$ ${porMorador} por morador. Na simulação, 1% equivale a cerca de R$ ${milhoes(x.economia(1))} mi.` },
    { n: '2', ir: 'atendimento', link: '→ 03 Atendimento',
      t: `O serviço trava na drenagem: ${br(x.pctDrenagemDoRecorte)}% dos chamados, ${br(med.drenagem)} dias de espera e ${umEmCada(x.pctParados)} pedidos parados.` },
    { n: '3', ir: 'recorrencia', link: '→ 04 a 07 Território',
      t: `De ${c.teste.rotulo.replace('–', ' a ')}, ${pct(c.pct_recorrencia)} dos chamados foram em ruas reincidentes. A ${rpas([x.rpaLacuna.rpa])} se destaca pelas lacunas na rede cadastrada e ${artigoAtendimento} ${rpas(x.rpasAtendimento)}, pelos pedidos sem atendimento.` },
  ];

  return (
    <section id="pulso" className="bloco pulso">
      <div className="pulso-topo">
        <div className="pulso-texto">
          <div className="pulso-chamada">
            <span className="bloco-num">01 — Pulso da cidade · {c.periodo}</span>
            <h1>R$ {valorMi} milhões para limpar o Recife. <em>E a drenagem espera {br(med.drenagem)} dias.</em></h1>
            <p>
              É o valor previsto para a limpeza urbana em {orc.ano}, cerca de R$ {porMorador} por morador.
              Entre {c.periodo_inicio} e {c.periodo_fim}, o 156 recebeu {br(c.recorte)} chamados de lixo, vias e drenagem.
              Na fila de {dataCurta(fila.data)} havia {br(x.filaTotal)} pedidos de drenagem, cerca de {umEmCada(x.pctParados)} parados.
            </p>
          </div>
          <div className="pulso-meta">
            <span>{terr.bairros} bairros · {terr.rpas} RPAs</span>
            <span>{br(terr.populacao)} moradores · Censo 2022</span>
            <span>{br(terr.hexagonos)} hexágonos de ~{x.hexKm2} km²</span>
            <span>{br(c.total)} demandas no 156</span>
          </div>
        </div>

        <div className="painel-orcamento">
          <i className="painel-circulo painel-circulo--1" /><i className="painel-circulo painel-circulo--2" />
          <span className="painel-rotulo">Orçamento previsto · limpeza urbana {orc.ano}</span>
          <div className="painel-valor"><span>R$</span><b>{valorMi}</b><span>mi</span></div>
          <span className="painel-morador">≈ R$ {porMorador} por morador no ano.</span>
          <div className="painel-eficiencia">
            {[1, 5, 10].map((p) => (
              <div key={p}><span>{p}% de eficiência</span><span>≈ R$ {milhoes(x.economia(p))} mi</span></div>
            ))}
          </div>
          <div className="painel-acoes">
            <button type="button" onClick={irPara('orcamento')}>Simular eficiência →</button>
            <span>previsto na LOA, não gasto realizado</span>
          </div>
        </div>
      </div>

      <div className="kpis">
        {kpis.map((k) => (
          <div key={k.rotulo}>
            <b style={{ color: k.cor }}>{k.valor}</b>
            <span className="forte">{k.rotulo}</span>
            <span className="kpi-sub">{k.sub}</span>
          </div>
        ))}
      </div>

      <div className="resumo">
        <div className="resumo-cab">
          <span className="resumo-titulo">Em três frases</span>
          <div className="resumo-legenda">
            <span><i style={{ background: MANGUE_700 }} />volume, oferta</span>
            <span><i style={{ background: BARRO_500 }} />demora, lacuna</span>
            <span><i style={{ background: BARRO_900 }} />o mais crítico</span>
            <span><i style={{ background: REFERENCIA }} />referência</span>
          </div>
        </div>
        <div className="resumo-cartoes">
          {resumo.map((r) => (
            <button key={r.n} type="button" onClick={irPara(r.ir)}>
              <span className="resumo-n">{r.n}</span>
              <span className="resumo-t">{r.t}</span>
              <span className="resumo-link">{r.link}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
