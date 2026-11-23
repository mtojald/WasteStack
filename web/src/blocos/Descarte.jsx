import { CabecalhoBloco, Figura, Trilho } from '../componentes/base.jsx';
import { br, juntar, maiuscula } from '../formato.js';
import { BARRO_500, BARRO_700, BARRO_900, MANGUE_500, MANGUE_700 } from '../cores.js';

// Nome de cada material no singular, para os títulos ("reciclável tem 106 locais; lâmpada e remédio, só 1").
const SINGULAR = { 'Recicláveis': 'reciclável', 'Eletrônicos': 'eletrônico', 'Óleo de cozinha': 'óleo de cozinha', 'Entulho': 'entulho',
  'Volumosos': 'volumoso', 'Poda': 'poda', 'Orgânico': 'orgânico', 'Pilhas': 'pilha', 'Pneus': 'pneu', 'Lâmpadas': 'lâmpada',
  'Medicamentos': 'remédio' };
const singular = (rotulo) => SINGULAR[rotulo] || rotulo.toLowerCase();
const ESCASSO = 5;   // regra de cor do design: até 5 locais = oferta que some

// 08 · Descarte e redes: onde dá para descartar cada material, ecoestações sem coordenada e redes cadastradas.
export default function Descarte({ x }) {
  const { t } = x;
  const d = t.descarte;
  const co = t.coleta;
  const mat = d.materiais;
  const maior = mat.reduce((a, b) => (b.valor > a.valor ? b : a));
  const menor = Math.min(...mat.map((m) => m.valor));
  const raros = mat.filter((m) => m.valor === menor).map((m) => singular(m.rotulo));
  const reciclaveis = mat.find((m) => m.rotulo === 'Recicláveis')?.valor ?? maior.valor;
  const comCoordenada = d.ecoestacoes - d.ecoestacoes_sem_coordenada;
  const maxRede = Math.max(co.drenagem_km, co.esgoto_km);

  return (
    <section id="descarte" className="bloco">
      <CabecalhoBloco num="08" rotulo="Descarte e redes" titulo="O que a cidade oferece para o descarte?">
        São {br(d.locais)} locais públicos de descarte, dos quais {br(reciclaveis)} recebem recicláveis. Ao lado, as redes de drenagem e esgoto cadastradas.
      </CabecalhoBloco>
      <div className="linha">
        <Figura id="08.1" rotulo="Onde descartar · 3 listas públicas" tamanho={23} estilo={{ flex: '1.3 1 400px' }}
          titulo={`${maiuscula(singular(maior.rotulo))} tem ${br(maior.valor)} locais; ${juntar(raros)}, só ${br(menor)}`}
          nota={`Nº de locais que recebem cada material, de ${br(d.locais)}. Um local pode receber vários.`}>
          <div className="ranking ranking--materiais">
            {mat.map((m) => (
              <div key={m.rotulo}>
                <span>{m.rotulo}</span>
                <Trilho valor={m.valor} max={d.locais} cor={m.valor >= 50 ? MANGUE_700 : m.valor > ESCASSO ? BARRO_500 : BARRO_900} />
                <span className="mono">{br(m.valor)}</span>
              </div>
            ))}
          </div>
        </Figura>

        <div className="coluna" style={{ flex: '1 1 320px' }}>
          <Figura id="08.2" solto rotulo="Ecoestações" tamanho={21} compacta
            titulo={`${br(d.ecoestacoes_sem_coordenada)} das ${br(d.ecoestacoes)} não estão no mapa`}>
            <div className="bolinhas" role="img" aria-label={`${comCoordenada} com coordenada e ${d.ecoestacoes_sem_coordenada} sem coordenada`}>
              {Array.from({ length: d.ecoestacoes }, (_, i) => (
                <i key={i} style={i < comCoordenada ? { background: MANGUE_700, borderColor: MANGUE_700 } : { borderColor: BARRO_700 }} />
              ))}
            </div>
            <div className="legenda legenda--bolinhas">
              <span><i style={{ background: MANGUE_700 }} />Com coordenada <span className="mono">{br(comCoordenada)}</span></span>
              <span><i style={{ border: `1.5px solid ${BARRO_700}` }} />Sem coordenada <span className="mono">{br(d.ecoestacoes_sem_coordenada)}</span></span>
            </div>
          </Figura>

          <Figura id="08.3" rotulo="Redes e setores cadastrados" compacta>
            <div className="ranking ranking--redes">
              <div><span>Drenagem</span><Trilho valor={co.drenagem_km} max={maxRede} cor={MANGUE_700} /><span className="mono">{br(co.drenagem_km)} km</span></div>
              <div><span>Esgoto</span><Trilho valor={co.esgoto_km} max={maxRede} cor={MANGUE_500} /><span className="mono">{br(co.esgoto_km)} km</span></div>
            </div>
            <div className="par-numeros par-numeros--30">
              <div><b>{br(co.setores_regulares)}</b><span>setores de coleta regular</span></div>
              <div><b>{br(co.setores_seletiva)}</b><span>setores de coleta seletiva</span></div>
            </div>
          </Figura>
        </div>
      </div>
    </section>
  );
}
