import { CabecalhoBloco, Empilhada, Figura, Legenda, Trilho } from '../componentes/base.jsx';
import { br, dataCurta, pct, umEmCada } from '../formato.js';
import { BARRO_300, BARRO_500, BARRO_700, BARRO_900, MANGUE_500, MANGUE_700 } from '../cores.js';

const SERVICOS = [
  { chave: 'lixo', rotulo: 'Lixo e descarte', legenda: 'Lixo', corTempo: BARRO_300, corParte: MANGUE_500 },
  { chave: 'vias', rotulo: 'Limpeza de vias', legenda: 'Vias', corTempo: BARRO_500, corParte: MANGUE_700 },
  { chave: 'drenagem', rotulo: 'Drenagem', legenda: 'Drenagem', corTempo: BARRO_900, corParte: BARRO_700 },
];

// 03 · Atendimento: volume e tempo de cada serviço lado a lado, o peso da limpeza no 156 e a fila de drenagem.
export default function Atendimento({ x }) {
  const c = x.t.central156;
  const cat = c.por_categoria;
  const med = c.mediana_dias;
  const fila = c.fila_drenagem;
  const maxChamados = Math.max(...SERVICOS.map((s) => cat[s.chave]));
  const maxDias = Math.max(...SERVICOS.map((s) => med[s.chave]));
  const pior = SERVICOS.reduce((a, b) => (med[b.chave] > med[a.chave] ? b : a)).chave;
  const parteRecorte = (chave) => (100 * cat[chave]) / c.recorte;
  const pctAbertos = (100 * fila.abertos) / x.filaTotal;

  const linhaServico = (s) => {
    const destaque = s.chave === pior;
    const celulas = (
      <>
        <span className={destaque ? 'servico-pior' : 'servico-nome'}>{s.rotulo}</span>
        <div className="barra-valor"><Trilho valor={cat[s.chave]} max={maxChamados} cor={MANGUE_700} altura={10} /><span>{br(cat[s.chave])}</span></div>
        <div className="barra-valor"><Trilho valor={med[s.chave]} max={maxDias} cor={destaque ? BARRO_900 : s.corTempo} altura={10} />
          <span className={destaque ? 'valor-pior' : undefined}>{br(med[s.chave])} d</span></div>
      </>
    );
    return destaque ? <div key={s.chave} className="servico-destaque">{celulas}</div> : <div key={s.chave} className="servico-linha">{celulas}</div>;
  };

  return (
    <section id="atendimento" className="bloco">
      <CabecalhoBloco num="03" rotulo="Atendimento por serviço" titulo="Qual serviço demora mais para ser atendido?">
        Drenagem: menos chamados, a maior espera e a fila mais travada. Volume e tempo ficam na mesma linha para serem lidos juntos.
      </CabecalhoBloco>
      <div className="linha">
        <Figura id="03.1" rotulo={`Central 156 · ${c.periodo_inicio}–${c.periodo_fim}`} estilo={{ flex: '2 1 560px' }}
          titulo={`Drenagem tem ${Math.round(x.drenagemSobreLixo)}% do volume do lixo e espera ${x.vezesDrenagem}× mais`}
          nota="Mesma escala dentro de cada coluna. Mediana: metade dos pedidos foi atendida antes, metade depois.">
          <div className="rolagem">
            <div className="servicos">
              <span /><span className="col-titulo">Chamados</span><span className="col-titulo">Mediana de atendimento</span>
              {SERVICOS.map(linhaServico)}
            </div>
          </div>
        </Figura>

        <div className="coluna" style={{ flex: '1 1 320px' }}>
          <Figura id="03.2" solto rotulo="Do total ao recorte" titulo={`${umEmCada(x.pctLimpezaNoTotal)} chamados do 156 é sobre limpeza`} tamanho={21} compacta>
            <div className="empilhada empilhada--base"><i style={{ width: `${x.pctLimpezaNoTotal}%`, background: MANGUE_700 }} /></div>
            <div className="duas-pontas">
              <span><span className="mono">{br(c.recorte)}</span> lixo, vias, drenagem</span>
              <span className="suave">de <span className="mono">{br(c.total)}</span></span>
            </div>
            <div style={{ marginTop: 6 }}>
              <Empilhada partes={SERVICOS.map((s) => ({ pct: parteRecorte(s.chave), cor: s.corParte }))} />
            </div>
            <Legenda itens={SERVICOS.map((s) => ({ rotulo: `${s.legenda} ${pct(parteRecorte(s.chave))}`, cor: s.corParte }))} />
          </Figura>

          <Figura id="03.3" solto rotulo={`Fila de drenagem · ${dataCurta(fila.data)}`} titulo={`${umEmCada(x.pctParados)} pedidos estão parados`} tamanho={21} compacta>
            <Empilhada partes={[{ pct: pctAbertos, cor: BARRO_500 }, { pct: x.pctParados, cor: BARRO_900 }]} />
            <div className="lista-fila">
              <span><i style={{ background: BARRO_500 }} /><span>Abertos, com movimento em {c.periodo_fim.slice(-4)}</span><span className="mono">{br(fila.abertos)}</span></span>
              <span><i style={{ background: BARRO_900 }} /><span>Parados desde {x.anosParados}</span><span className="mono forte-500">{br(fila.parados)}</span></span>
            </div>
          </Figura>
        </div>
      </div>
    </section>
  );
}
