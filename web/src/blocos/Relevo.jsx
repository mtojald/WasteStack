import { CabecalhoBloco, Empilhada, Figura, Trilho } from '../componentes/base.jsx';
import { br, fracaoBarra, juntar, pct } from '../formato.js';
import { BARRO_300, BARRO_900, MANGUE_700, REFERENCIA, TINTA } from '../cores.js';

const REGIMES = [['morro', 'Morro'], ['planicie', 'Planície'], ['indefinido', 'Indefinido']];
const NOME_REGIME = { morro: 'O morro', planicie: 'A planície', indefinido: 'O grupo indefinido' };
const GRUPOS_DC = { social: 'Social', monitoramento: 'Monitoramento', vistoria: 'Vistoria', lona: 'Lona', zeladoria: 'Zeladoria',
  outro: 'Outro', deslizamento: 'Deslizamento', alagamento: 'Alagamento' };
const SERVICO_CURTO = { 'Limpeza de drenagem': 'drenagem', 'Lixo e descarte': 'lixo', 'Limpeza de vias': 'limpeza de vias' };

// 06 · Relevo e água: o morro concentra a prioridade e a Defesa Civil; a beira do rio pesa só para alguns serviços.
export default function Relevo({ x }) {
  const { t } = x;
  const reg = t.morros.regime_prioridade;
  const m = t.morros;
  const agua = t.agua;
  const colunas = [
    ['hexagonos', `Hexágonos da cidade · base (${br(reg.totais.hexagonos)})`],
    ['acima_limiar', `Acima do limiar do score (${br(reg.totais.acima_limiar)})`],
    ['zonas_silencio', `Zonas de silêncio (${br(reg.totais.zonas_silencio)})`],
    ['fila', `Fila de prioridade (${br(reg.totais.fila)})`],
  ];
  const critico = x.regimeCritico;

  const maxAcoes = Math.max(...m.por_grupo.map((g) => g.acoes));
  const acimaDoEsperado = agua.razoes.filter((r) => r.valor > 1).map((r) => SERVICO_CURTO[r.categoria] || r.categoria.toLowerCase());
  const tituloAgua = acimaDoEsperado.length === 0 ? 'Na beira do rio, nenhum serviço passa do esperado'
    : `Na beira do rio, só ${juntar(acimaDoEsperado)} ${acimaDoEsperado.length > 1 ? 'passam' : 'passa'} do esperado`;
  // escala do eixo: de 0 a pelo menos 1,5, com folga de 20% sobre a maior razão (1,0 fica sempre visível)
  const escalaAgua = Math.max(1.5, Math.ceil(Math.max(...agua.razoes.map((r) => r.valor)) * 1.2 * 2) / 2);

  return (
    <section id="relevo" className="bloco">
      <CabecalhoBloco num="06" rotulo="Morro, rio e encosta" titulo="O relevo e a água mudam o problema?">
        O morro concentra a prioridade e a presença da Defesa Civil.
        {' '}{acimaDoEsperado.length ? `A beira do rio só pesa para ${juntar(acimaDoEsperado)}.` : 'A beira do rio não pesa mais que o esperado em nenhum serviço.'}
      </CabecalhoBloco>

      <Figura id="06.1" rotulo="Regime territorial dos hexágonos"
        titulo={`${NOME_REGIME[critico]} tem ${fracaoBarra(x.parteRegime(critico, 'hexagonos'))} dos hexágonos, mas ${fracaoBarra(x.parteRegime(critico, 'acima_limiar'))} dos que passam do limiar de prioridade`}
        nota="Compare cada coluna com a base cinza. “Indefinido” = sem evidência de morro ou planície no próprio hexágono; não há dado de relevo.">
        <div className="rolagem">
          <div className="matriz matriz--regime">
            <span />
            {colunas.map(([k, rotulo]) => <span key={k} className="matriz-cab">{rotulo}</span>)}
            {REGIMES.map(([chave, rotulo]) => [
              <span key={chave} className="forte">{rotulo}</span>,
              ...colunas.map(([k], i) => {
                const n = reg.por_regime[chave][k];
                const parte = x.parteRegime(chave, k);
                return (
                  <div key={`${chave}-${k}`} className="matriz-celula">
                    <div className="matriz-valores"><span>{br(n)}</span><span className="suave">{br(parte)}%</span></div>
                    <div className="trilho"><i style={{ width: `${parte}%`, background: i === 0 ? REFERENCIA : (chave === critico ? BARRO_900 : BARRO_300) }} /></div>
                  </div>
                );
              }),
            ])}
          </div>
        </div>
      </Figura>

      <div className="linha">
        <Figura id="06.2" rotulo={`Defesa Civil · ${m.periodo}`} tamanho={23} estilo={{ flex: '1.4 1 440px' }}
          titulo={`${br(m.acoes / 1000)} mil ações, ${br(m.pct_morro)}% no morro, e só ${br(m.alagamento_registros)} de alagamento`}
          nota="Ações por grupo. Mostra onde o poder público está presente no morro; não serve como mapa de alagamentos.">
          <Empilhada partes={[{ pct: m.pct_morro, cor: MANGUE_700 }, { pct: 100 - m.pct_morro, cor: REFERENCIA }]} />
          <div className="duas-pontas">
            <span>Regionais de morro <span className="mono forte-500">{pct(m.pct_morro)}</span></span>
            <span className="suave">demais {pct(100 - m.pct_morro)}</span>
          </div>
          <div className="ranking ranking--dc">
            {m.por_grupo.map((g) => {
              const pior = g.grupo === 'alagamento';
              return (
                <div key={g.grupo}>
                  <span style={{ fontWeight: pior ? 700 : 400, color: pior ? BARRO_900 : TINTA }}>{GRUPOS_DC[g.grupo] || g.grupo}</span>
                  <Trilho valor={g.acoes} max={maxAcoes} cor={pior ? BARRO_900 : MANGUE_700} />
                  <span className="mono">{br(g.acoes)}</span>
                </div>
              );
            })}
          </div>
        </Figura>

        <Figura id="06.3" rotulo="Faixas marginais de rio" tamanho={23} estilo={{ flex: '1 1 320px' }} titulo={tituloAgua}>
          <p className="fig-sub">Chamados na faixa ÷ esperado pelo km de via na faixa (1,0 = proporcional)</p>
          <div className="pontos">
            {agua.razoes.map((r) => {
              const pos = `${(100 * r.valor) / escalaAgua}%`;
              return (
                <div key={r.categoria} className="pontos-linha">
                  <span>{r.categoria}</span>
                  <div className="pontos-trilho">
                    <i className="pontos-base" />
                    <i className="pontos-ref" style={{ left: `${100 / escalaAgua}%` }} />
                    <i className="pontos-ponto" style={{ left: pos, background: r.valor > 1 ? BARRO_900 : MANGUE_700 }} />
                    <span style={{ left: pos }}>{br(r.valor, 2)}</span>
                  </div>
                </div>
              );
            })}
            <div className="pontos-linha">
              <span /><div className="pontos-eixo"><span style={{ left: `${100 / escalaAgua}%` }}>esperado 1,0</span></div>
            </div>
          </div>
          <div className="destaque-numero" style={{ marginTop: 'auto' }}>
            <b>{br(agua.pct_area_faixa)}%</b><span>da área dos bairros é faixa de proteção de rio</span>
          </div>
        </Figura>
      </div>
    </section>
  );
}
