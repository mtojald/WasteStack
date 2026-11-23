import { CabecalhoBloco, Figura } from '../componentes/base.jsx';
import { br, pct } from '../formato.js';
import { BARRO_300, BARRO_500, BARRO_700, MANGUE_500, MANGUE_900, REFERENCIA } from '../cores.js';

// Cor e peso de cada critério do teste de partida: o vencedor em mangue escuro e o score atual em barro.
const ESTILO_CRITERIO = {
  'Ruas com mais histórico': [MANGUE_900, 700],
  'Histórico simples (hexágono)': [MANGUE_500, 400],
  'Score v0 · mais demanda': [BARRO_300, 400],
  'Score v0 · equilibrado': [BARRO_700, 700],
  'Score v0 · mais risco': [BARRO_300, 400],
};

// 04 · Recorrência: o problema volta à mesma rua, e o histórico ainda prevê melhor que o score.
export default function Recorrencia({ x }) {
  const { t } = x;
  const c = t.central156;
  const cb = t.cobertura;
  const anoTeste = c.teste.fim.slice(0, 4);
  const quadrados = Math.round(c.pct_recorrencia);
  const partida = cb.teste_partida;
  const escala = Math.ceil(Math.max(...partida.map((p) => p.pct)) / 10) * 10;
  const km = partida.map((p) => p.km_via).filter((v) => v != null);
  const acaso = (100 * cb.teste.acaso) / escala;

  return (
    <section id="recorrencia" className="bloco">
      <CabecalhoBloco num="04" rotulo="Recorrência e prioridade" titulo="O problema volta ao mesmo lugar? Dá para antecipar?">
        Sim, volta, e por isso o histórico de chamados é hoje o melhor guia. O modelo de prioridade ainda não o supera.
      </CabecalhoBloco>
      <div className="linha">
        <Figura id="04.1" rotulo={`Chamados de ${c.teste.rotulo}`} tamanho={23} estilo={{ flex: '1 1 320px' }}
          titulo={`${quadrados} de cada 100 chamados caem em rua que já tinha chamado`}
          nota={`Cada quadrado = 1% de ${br(c.teste.chamados)} chamados (${pct(c.pct_recorrencia)}).`}>
          <div className="waffle" role="img" aria-label={`${quadrados} de 100 quadrados em destaque`}>
            {Array.from({ length: 100 }, (_, i) => <i key={i} style={{ background: i < quadrados ? BARRO_500 : '#EBD9CB' }} />)}
          </div>
          <div className="par-numeros">
            <div><b>{c.ruas_20_meses}</b><span>ruas com chamado em 20+ dos {c.meses_historico} meses</span></div>
            <div><b>{br(c.ruas_10_mais)}</b><span>ruas com 10 ou mais chamados</span></div>
          </div>
        </Figura>

        <Figura id="04.2" rotulo={`Teste de partida · ${c.teste.rotulo}`} tamanho={23} estilo={{ flex: '2 1 540px' }}
          titulo={`O histórico das ruas acerta ${Math.round(cb.teste.ruas)}%; o score de prioridade, ${Math.round(cb.teste.score)}%`}
          nota="O score troca parte da demanda por risco estrutural: não é previsor de chamados. Resultado registrado sem ajuste.">
          <p className="fig-sub">
            % dos chamados de {anoTeste} que caíram no topo escolhido por cada critério, com {Math.round(Math.min(...km))} a {Math.round(Math.max(...km))} km de via em cada um
          </p>
          <div className="partida">
            {partida.map((p) => {
              const [cor, peso] = ESTILO_CRITERIO[p.criterio] || [REFERENCIA, 400];
              return (
                <div key={p.criterio} className="partida-linha">
                  <span style={{ fontWeight: peso }}>{p.criterio}</span>
                  <div className="trilho trilho--12">
                    <i style={{ width: `${(100 * p.pct) / escala}%`, background: cor }} />
                    <span className="linha-acaso" style={{ left: `${acaso}%` }} />
                  </div>
                  <span className="mono" style={{ fontWeight: peso }}>{pct(p.pct)}</span>
                </div>
              );
            })}
            <div className="partida-linha">
              <span /><div className="eixo-acaso"><span style={{ left: `${acaso}%` }}>acaso {br(cb.teste.acaso)}%</span></div><span />
            </div>
          </div>
        </Figura>
      </div>
    </section>
  );
}
