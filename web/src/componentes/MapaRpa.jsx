import { useMemo } from 'react';
import { PAPEL, RAMPA, TINTA } from '../cores.js';

const LARGURA = 420;

// Projeção simples para a escala de uma cidade: longitude corrigida pelo cosseno da latitude média.
// Os contornos chegam da API em WGS84 (lon, lat), simplificados a ~40 m pelo notebook 28.
function projetor(rpas) {
  const pontos = rpas.flatMap((r) => r.poligonos.flat(2));
  const lons = pontos.map((p) => p[0]);
  const lats = pontos.map((p) => p[1]);
  const [lon0, lon1, lat0, lat1] = [Math.min(...lons), Math.max(...lons), Math.min(...lats), Math.max(...lats)];
  const k = Math.cos((((lat0 + lat1) / 2) * Math.PI) / 180);
  const escala = LARGURA / ((lon1 - lon0) * k);
  const altura = (lat1 - lat0) * escala;
  const xy = ([lon, lat]) => [(lon - lon0) * k * escala, (lat1 - lat) * escala];
  const caminho = (poligonos) => poligonos
    .map((aneis) => aneis.map((anel) => `M${anel.map((p) => xy(p).map((v) => v.toFixed(1)).join(' ')).join('L')}Z`).join(''))
    .join('');
  return { altura, xy, caminho };
}

// Mapa coroplético das RPAs: uma medida por vez, cor do menor ao maior valor e o número impresso em cada região.
export default function MapaRpa({ mapa, valores, formatar, selecionada, aoSelecionar, descricao }) {
  const geo = useMemo(() => {
    const p = projetor(mapa.rpas);
    return {
      altura: p.altura,
      rpas: mapa.rpas.map((r) => ({ ...r, d: p.caminho(r.poligonos), xy: p.xy(r.rotulo) })),
      bairros: mapa.bairros.map((b) => p.caminho(b.poligonos)).join(''),
    };
  }, [mapa]);

  const lista = Object.values(valores);
  const [min, max] = [Math.min(...lista), Math.max(...lista)];
  const passo = (v) => Math.min(RAMPA.length - 1, Math.floor(((v - min) / (max - min || 1)) * RAMPA.length));
  const sel = geo.rpas.find((r) => r.rpa === selecionada);

  return (
    <div className="mapa">
      <svg viewBox={`0 0 ${LARGURA} ${geo.altura.toFixed(1)}`} role="img"
        aria-label={`${descricao}. ${geo.rpas.map((r) => `RPA ${r.rpa} (${r.nome}) ${formatar(valores[r.rpa])}`).join('; ')}`}>
        {geo.rpas.map((r) => (
          <path key={r.rpa} d={r.d} className="mapa-rpa" style={{ fill: RAMPA[passo(valores[r.rpa])] }}
            onMouseEnter={() => aoSelecionar(r.rpa)} onClick={() => aoSelecionar(r.rpa)} />
        ))}
        <path d={geo.bairros} className="mapa-bairros" />
        {sel && <path d={sel.d} className="mapa-selecao" />}
      </svg>
      {geo.rpas.map((r) => {
        const escuro = passo(valores[r.rpa]) >= RAMPA.length - 2;
        return (
          <div key={r.rpa} className="mapa-rotulo"
            style={{ left: `${(100 * r.xy[0]) / LARGURA}%`, top: `${(100 * r.xy[1]) / geo.altura}%`, color: escuro ? PAPEL : TINTA }}>
            <span>RPA {r.rpa}</span><b>{formatar(valores[r.rpa])}</b>
          </div>
        );
      })}
    </div>
  );
}

// Cor de um valor na rampa de 6 passos, do menor ao maior valor da medida.
export function corDaMedida(valores) {
  const lista = Object.values(valores);
  const [min, max] = [Math.min(...lista), Math.max(...lista)];
  return (v) => RAMPA[Math.min(RAMPA.length - 1, Math.floor(((v - min) / (max - min || 1)) * RAMPA.length))];
}
