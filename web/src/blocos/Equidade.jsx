import { CabecalhoBloco, Figura } from '../componentes/base.jsx';
import { br, pct } from '../formato.js';
import { BARRO_500, BARRO_900, MANGUE_500, MANGUE_700, REFERENCIA } from '../cores.js';

const forcaDaRelacao = (r) => {
  const a = Math.abs(r);
  if (a < 0.2) return 'quase não se relacionam';
  if (a < 0.4) return 'se relacionam pouco';
  return 'se relacionam';
};
const rotuloQuartil = (q) => q.replace(/\s*\((.+)\)/, ' · $1');   // "Q1 (menor V0)" -> "Q1 · menor V0"

// 07 · Carência × reclamação: o 156 mede quem liga, não onde há lixo.
export default function Equidade({ x }) {
  const { t } = x;
  const cb = t.cobertura;
  const ano = t.central156.teste.fim.slice(0, 4);
  const q = cb.quartis;
  const q1 = q[0];
  const maxChamados = Math.max(...q.map((r) => r.chamados_2026));
  const maxTopo = Math.max(...q.flatMap((r) => [r.no_topo_score, r.no_topo_historico]));
  const hex = q.map((r) => r.hexagonos);
  const loc = q.map((r) => r.pct_localizado);
  const posicao = ((cb.correlacao + 1) / 2) * 100;   // régua de −1 a +1

  return (
    <section id="equidade" className="bloco">
      <CabecalhoBloco num="07" rotulo="Carência × reclamação" titulo="Quem mais precisa é quem mais reclama?">
        Não. O 156 conta quem liga, e não onde há lixo. Este bloco mede o tamanho dessa distorção.
      </CabecalhoBloco>
      <div className="linha">
        <Figura id="07.1" solto rotulo="Correlação por bairro" tamanho={23} estilo={{ flex: '1 1 320px' }}
          titulo={`Carência e reclamação ${forcaDaRelacao(cb.correlacao)}`}
          nota="Zona de silêncio: carência esperada no quartil de cima e chamados no quartil de baixo. É hipótese, não prova.">
          <div className="regua">
            <div className="regua-linha">
              <i className="regua-ponta" style={{ left: 0 }} />
              <i className="regua-zero" />
              <i className="regua-ponta" style={{ right: 0 }} />
              <i className="regua-ponto" style={{ left: `${posicao}%` }} />
              <span style={{ left: `${posicao}%` }}>{br(cb.correlacao, 2)}</span>
            </div>
            <div className="regua-eixo"><span>−1</span><span>0 · sem relação</span><span>+1</span></div>
          </div>
          <p className="fig-sub" style={{ fontSize: 14 }}>Correlação de Spearman entre a carência do bairro e os chamados por habitante.</p>
          <div className="destaque-numero destaque-numero--barro">
            <b>{br(cb.zonas)}</b>
            <span>zonas de silêncio entre {br(cb.hexagonos_urbanizados)} hexágonos urbanizados, em {br(cb.zonas_bairros)} bairros</span>
          </div>
        </Figura>

        <Figura id="07.2" rotulo="Auditoria por quartil V0 do bairro" tamanho={23} estilo={{ flex: '2 1 540px' }}
          titulo={`${rotuloQuartil(q1.quartil).split(' · ')[0]} tem ${br(q1.hexagonos)} hexágonos e só ${br(Math.round(q1.chamados_2026))} chamados em ${ano}, e a localização não explica a diferença`}
          nota={`Os quatro quartis têm quase o mesmo número de hexágonos (${Math.min(...hex)} a ${Math.max(...hex)}) e de localização (${Math.round(Math.min(...loc))}% a ${Math.round(Math.max(...loc))}%). A diferença de chamados não vem de falha de localização. Q1 = menor V0.`}>
          <div className="rolagem">
            <div className="matriz matriz--quartil">
              <span />
              {[`Chamados ${ano} localizados`, 'Hexágonos no topo · score', 'Hexágonos no topo · histórico', '% do recorte localizado']
                .map((h) => <span key={h} className="matriz-cab">{h}</span>)}
              {q.map((r, i) => {
                const celulas = [
                  [br(Math.round(r.chamados_2026)), (100 * r.chamados_2026) / maxChamados, i === 0 ? BARRO_900 : MANGUE_700],
                  [String(r.no_topo_score), (100 * r.no_topo_score) / maxTopo, BARRO_500],
                  [String(r.no_topo_historico), (100 * r.no_topo_historico) / maxTopo, MANGUE_500],
                  [pct(r.pct_localizado), r.pct_localizado, REFERENCIA],
                ];
                return [
                  <span key={r.quartil} className="matriz-rotulo"><span className="forte">{rotuloQuartil(r.quartil)}</span><span className="mono suave">{r.hexagonos} hex.</span></span>,
                  ...celulas.map(([texto, largura, cor], j) => (
                    <div key={`${r.quartil}-${j}`} className="matriz-celula">
                      <span className="mono forte-500">{texto}</span>
                      <div className="trilho"><i style={{ width: `${largura}%`, background: cor }} /></div>
                    </div>
                  )),
                ];
              })}
            </div>
          </div>
        </Figura>
      </div>
    </section>
  );
}
