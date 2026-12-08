import { useEffect, useRef, useState } from 'react';
import Papa from 'papaparse';

const maplibregl = window.maplibregl;

const ESTILOS = {
  claro: 'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json',
  escuro: 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json',
};

const temaInicial = () => {
  const h = new Date().getHours();
  return h >= 6 && h <= 18 ? 'claro' : 'escuro';
};

export default function MapaWasteTrack() {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const baseGeoRef = useRef(null);
  const focosGeoRef = useRef(null);

  const [tema, setTema] = useState(temaInicial);
  const [mostrarBairros, setMostrarBairros] = useState(true);
  const [mostrarCanais, setMostrarCanais] = useState(true);
  const [status, setStatus] = useState({
    ok: false,
    texto: 'Carregue um CSV do 156 (ex.: 156_2025.csv) para plotar os focos de lixo no mapa.',
  });

  function aplicarCamadas(map) {
    // 1. Bairros do Recife (da API /api/mapa/base)
    if (baseGeoRef.current?.bairros && !map.getSource('bairros-recife')) {
      map.addSource('bairros-recife', { type: 'geojson', data: baseGeoRef.current.bairros });
      map.addLayer({
        id: 'camada-bairros',
        type: 'line',
        source: 'bairros-recife',
        layout: { visibility: mostrarBairros ? 'visible' : 'none' },
        paint: { 'line-color': '#327d35', 'line-width': 1, 'line-opacity': 0.35 },
      });
    }

    // 2. Faixas marginais de canais e rios (da API /api/mapa/base)
    if (baseGeoRef.current?.faixas && !map.getSource('faixas-canais')) {
      map.addSource('faixas-canais', { type: 'geojson', data: baseGeoRef.current.faixas });
      map.addLayer({
        id: 'camada-faixas',
        type: 'fill',
        source: 'faixas-canais',
        layout: { visibility: mostrarCanais ? 'visible' : 'none' },
        paint: { 'fill-color': '#267f91', 'fill-opacity': 0.32 },
      });
    }

    // 3. Focos de lixo (CSV processado)
    if (focosGeoRef.current) {
      if (map.getLayer('camada-circulos-lixo')) map.removeLayer('camada-circulos-lixo');
      if (map.getSource('focos-lixo')) map.removeSource('focos-lixo');

      map.addSource('focos-lixo', { type: 'geojson', data: focosGeoRef.current });
      map.addLayer({
        id: 'camada-circulos-lixo',
        type: 'circle',
        source: 'focos-lixo',
        paint: {
          'circle-color': [
            'interpolate', ['linear'], ['get', 'volume_estimado'],
            1, '#f2df91',
            5, '#bd6246',
            15, '#a4422f',
            30, '#783729',
          ],
          'circle-radius': [
            'interpolate', ['linear'], ['get', 'volume_estimado'],
            1, 6,
            5, 12,
            20, 26,
          ],
          'circle-opacity': 0.85,
          'circle-stroke-width': 1.2,
          'circle-stroke-color': '#1e241f',
        },
      });
    }
  }

  // Inicializa o mapa MapLibre
  useEffect(() => {
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: ESTILOS[tema],
      center: [-34.90, -8.05],
      zoom: 11.4,
    });

    map.addControl(new maplibregl.NavigationControl(), 'top-right');
    mapRef.current = map;

    map.on('load', async () => {
      if (!baseGeoRef.current) {
        try {
          const resp = await fetch('/api/mapa/base');
          if (resp.ok) baseGeoRef.current = await resp.json();
        } catch {
          // Segue funcionando mesmo se a API base estiver offline
        }
      }
      aplicarCamadas(map);
    });

    map.on('click', 'camada-circulos-lixo', (e) => {
      const coords = e.features[0].geometry.coordinates.slice();
      const { volume_estimado, servicos } = e.features[0].properties;
      new maplibregl.Popup()
        .setLngLat(coords)
        .setHTML(
          `<div style="font-family: sans-serif; font-size: 13px; color: #1e241f;">
            <strong>Foco identificado</strong><br/>
            <b>${volume_estimado}</b> chamado(s) agrupado(s) neste raio de ~11 m.<br/>
            <span style="color:#4f5b52; font-size:12px;">${servicos || 'Limpeza urbana / entulho'}</span>
          </div>`
        )
        .addTo(map);
    });

    map.on('mouseenter', 'camada-circulos-lixo', () => { map.getCanvas().style.cursor = 'pointer'; });
    map.on('mouseleave', 'camada-circulos-lixo', () => { map.getCanvas().style.cursor = ''; });

    return () => { map.remove(); mapRef.current = null; };
  }, [tema]);

  // Liga/desliga camadas base
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.isStyleLoaded()) return;
    if (map.getLayer('camada-bairros')) {
      map.setLayoutProperty('camada-bairros', 'visibility', mostrarBairros ? 'visible' : 'none');
    }
    if (map.getLayer('camada-faixas')) {
      map.setLayoutProperty('camada-faixas', 'visibility', mostrarCanais ? 'visible' : 'none');
    }
  }, [mostrarBairros, mostrarCanais]);

  // Processa o CSV do 156 (mesma lógica do seu mvp.html)
  function aoEscolherCsv(ev) {
    const arquivo = ev.target.files?.[0];
    if (!arquivo) return;

    setStatus({ ok: false, texto: 'Processando tabela do 156...' });

    Papa.parse(arquivo, {
      header: true,
      skipEmptyLines: true,
      delimiter: ';',
      complete: ({ data }) => {
        const agrupados = {};
        let validos = 0;

        data.forEach((linha) => {
          const lat = parseFloat(linha.latitude);
          const lon = parseFloat(linha.longitude);
          const servico = linha.SERVICO_DESCRICAO ? linha.SERVICO_DESCRICAO.toUpperCase() : '';

          if (!isNaN(lat) && !isNaN(lon)) {
            const ehLixo =
              servico.includes('ENTULHO') ||
              servico.includes('LIXO') ||
              servico.includes('LIMPEZA') ||
              servico.includes('CAPINACAO');

            if (ehLixo) {
              const chave = `${lat.toFixed(4)},${lon.toFixed(4)}`;
              if (!agrupados[chave]) {
                agrupados[chave] = { lat, lon, volume: 1, tipos: new Set([servico]) };
              } else {
                agrupados[chave].volume += 1;
                if (agrupados[chave].tipos.size < 3) agrupados[chave].tipos.add(servico);
              }
              validos++;
            }
          }
        });

        focosGeoRef.current = {
          type: 'FeatureCollection',
          features: Object.values(agrupados).map((f) => ({
            type: 'Feature',
            geometry: { type: 'Point', coordinates: [f.lon, f.lat] },
            properties: {
              volume_estimado: f.volume,
              servicos: Array.from(f.tipos).join(' · '),
            },
          })),
        };

        if (mapRef.current?.isStyleLoaded()) aplicarCamadas(mapRef.current);

        setStatus({
          ok: true,
          texto: `${validos.toLocaleString('pt-BR')} chamados agrupados em ${Object.keys(agrupados).length.toLocaleString('pt-BR')} focos.`,
        });
      },
    });
  }

  return (
    <div className="mapa-shell">
      <aside className="mapa-painel" aria-label="Controles e legenda do mapa">
        <div className="painel-bloco">
          <h2>1. Base de chamados</h2>
          <div className="upload-box">
            <label htmlFor="csv-156">Carregar tabela do 156 (.csv)</label>
            <input id="csv-156" type="file" accept=".csv" onChange={aoEscolherCsv} />
          </div>
          <div className={`status-mapa${status.ok ? ' ok' : ''}`} style={{ marginTop: 10 }}>
            {status.texto}
          </div>
        </div>

        <div className="painel-bloco">
          <h2>2. Camadas do território</h2>
          <div className="camadas-lista">
            <label className="camada-toggle">
              <input type="checkbox" checked={mostrarCanais} onChange={(e) => setMostrarCanais(e.target.checked)} />
              Faixas marginais (rios e canais)
            </label>
            <label className="camada-toggle">
              <input type="checkbox" checked={mostrarBairros} onChange={(e) => setMostrarBairros(e.target.checked)} />
              Limites dos bairros do Recife
            </label>
          </div>
        </div>

        <div className="painel-bloco">
          <h2>3. Como ler a legenda</h2>
          <p style={{ marginBottom: 10 }}>
            Cada círculo agrupa chamados de lixo, entulho, limpeza ou capinação em um raio de ~11 metros. Quanto maior e mais escuro, mais recorrente é o foco.
          </p>
          <div className="legenda-escala">
            <div className="legenda-item">
              <span className="legenda-bolinha" style={{ width: 10, height: 10, background: '#f2df91' }} />
              <span>1 a 4 chamados — ponto isolado</span>
            </div>
            <div className="legenda-item">
              <span className="legenda-bolinha" style={{ width: 14, height: 14, background: '#bd6246' }} />
              <span>5 a 14 chamados — foco recorrente</span>
            </div>
            <div className="legenda-item">
              <span className="legenda-bolinha" style={{ width: 18, height: 18, background: '#a4422f' }} />
              <span>15 a 29 chamados — ponto crítico</span>
            </div>
            <div className="legenda-item">
              <span className="legenda-bolinha" style={{ width: 22, height: 22, background: '#783729' }} />
              <span>30+ chamados — acúmulo crônico</span>
            </div>
            <div className="legenda-item" style={{ marginTop: 4 }}>
              <span className="legenda-linha" style={{ background: '#267f91' }} />
              <span>Áreas próximas a canais e rios</span>
            </div>
          </div>
        </div>

        <div className="painel-bloco" style={{ marginTop: 'auto' }}>
          <button
            type="button"
            className="btn-tema"
            onClick={() => setTema((t) => (t === 'claro' ? 'escuro' : 'claro'))}
          >
            Alternar mapa: {tema === 'claro' ? 'Modo escuro' : 'Modo claro'}
          </button>
        </div>
      </aside>

      <div className="mapa-canvas-wrap">
        <div ref={containerRef} className="mapa-canvas" />
      </div>
    </div>
  );
}