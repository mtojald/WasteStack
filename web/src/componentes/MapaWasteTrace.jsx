import { useEffect, useRef, useState } from 'react';
import Papa from 'papaparse';
import {
  CATEGORIAS,
  classificarServico,
  nivelPorVolume,
  registrarIconesMapa,
} from './servicos156.js';

const maplibregl = window.maplibregl;

const ESTILOS = {
  claro: 'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json',
  escuro: 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json',
};

function IconeForma({ forma }) {
  return (
    <svg viewBox="0 0 20 20" width="16" height="16" className="legenda-svg" aria-hidden="true">
      {forma === 'circulo' && <circle cx="10" cy="10" r="7" />}
      {forma === 'quadrado' && <rect x="3.5" y="3.5" width="13" height="13" rx="2.5" />}
      {forma === 'triangulo' && <polygon points="10,2.5 18,17 2,17" />}
      {forma === 'losango' && <polygon points="10,2 18,10 10,18 2,10" />}
      {forma === 'gota' && (
        <path d="M10 2.2 C14.8 8.2 16.5 11.4 15.2 14.5 A6 6 0 0 1 4.8 14.5 C3.5 11.4 5.2 8.2 10 2.2 Z" />
      )}
    </svg>
  );
}

export default function MapaWasteTrace({ tema }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const baseGeoRef = useRef(null);
  const focosGeoRef = useRef(null);
  const reqIdRef = useRef(0);
  const cameraRef = useRef({
    center: [-34.90, -8.05],
    zoom: 11.4,
    bearing: 0,
    pitch: 0,
  });

  const [mostrarBairros, setMostrarBairros] = useState(true);
  const [mostrarCanais, setMostrarCanais] = useState(true);
  const [categoriasAtivas, setCategoriasAtivas] = useState(() => CATEGORIAS.map((c) => c.id));
  const [anosDisponiveis, setAnosDisponiveis] = useState([]);
  const [anoSelecionado, setAnoSelecionado] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [status, setStatus] = useState({
    ok: false,
    texto: 'Carregando base da Central 156...',
  });

  const filtrosRef = useRef({ mostrarBairros, mostrarCanais, categoriasAtivas });
  filtrosRef.current = { mostrarBairros, mostrarCanais, categoriasAtivas };

  function aplicarCamadas(map) {
    registrarIconesMapa(map, tema);
    const {
      mostrarBairros: verBairros,
      mostrarCanais: verCanais,
      categoriasAtivas: cats,
    } = filtrosRef.current;

    const antesDosFocos = map.getLayer('camada-focos-lixo') ? 'camada-focos-lixo' : undefined;

    // 1. Bairros do Recife
    if (baseGeoRef.current?.bairros && !map.getSource('bairros-recife')) {
      map.addSource('bairros-recife', { type: 'geojson', data: baseGeoRef.current.bairros });
      map.addLayer(
        {
          id: 'camada-bairros',
          type: 'line',
          source: 'bairros-recife',
          layout: { visibility: verBairros ? 'visible' : 'none' },
          paint: {
            'line-color': tema === 'escuro' ? '#a9c4b9' : '#327d35',
            'line-width': 1,
            'line-opacity': 0.35,
          },
        },
        antesDosFocos
      );
    }

    // 2. Faixas marginais de canais e rios
    if (baseGeoRef.current?.faixas && !map.getSource('faixas-canais')) {
      map.addSource('faixas-canais', { type: 'geojson', data: baseGeoRef.current.faixas });
      map.addLayer(
        {
          id: 'camada-faixas',
          type: 'fill',
          source: 'faixas-canais',
          layout: { visibility: verCanais ? 'visible' : 'none' },
          paint: { 'fill-color': '#267f91', 'fill-opacity': 0.32 },
        },
        antesDosFocos
      );
    }

    // 3. Focos de lixo com símbolos por categoria
    if (focosGeoRef.current) {
      if (map.getLayer('camada-focos-lixo')) map.removeLayer('camada-focos-lixo');
      if (map.getSource('focos-lixo')) map.removeSource('focos-lixo');

      map.addSource('focos-lixo', { type: 'geojson', data: focosGeoRef.current });
      map.addLayer({
        id: 'camada-focos-lixo',
        type: 'symbol',
        source: 'focos-lixo',
        filter: ['in', ['get', 'categoria'], ['literal', cats]],
        layout: {
          'icon-image': ['get', 'icone'],
          'icon-size': [
            'interpolate', ['linear'], ['get', 'volume_estimado'],
            1, 0.52,
            5, 0.78,
            15, 1.05,
            30, 1.32,
          ],
          'icon-allow-overlap': true,
          'icon-ignore-placement': true,
        },
        paint: {
          'icon-opacity': 0.9,
        },
      });
    }
  }

  async function carregarFocosApi(ano = '') {
    const idAtual = ++reqIdRef.current;
    setCarregando(true);
    setStatus({
      ok: false,
      texto: ano === 'todos'
        ? 'Carregando todos os anos da Central 156...'
        : `Carregando chamados do 156${ano ? ` (${ano})` : ''}...`,
    });

    try {
      const url = ano ? `/api/mapa/focos?ano=${encodeURIComponent(ano)}` : '/api/mapa/focos';
      const resp = await fetch(url);
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const dados = await resp.json();

      if (idAtual !== reqIdRef.current) return;

      focosGeoRef.current = dados.geojson;
      setAnosDisponiveis(dados.anos_disponiveis || []);
      setAnoSelecionado(dados.ano);

      if (mapRef.current?.isStyleLoaded()) aplicarCamadas(mapRef.current);

      const rotuloPeriodo = dados.ano === 'todos' ? 'todos os anos' : dados.ano;
      setStatus({
        ok: true,
        texto: `${dados.chamados_validos.toLocaleString('pt-BR')} chamados (${rotuloPeriodo}) agrupados em ${dados.total_focos.toLocaleString('pt-BR')} focos.`,
      });
    } catch {
      if (idAtual !== reqIdRef.current) return;
      setStatus({
        ok: false,
        texto: 'Não foi possível carregar automaticamente pela API. Você ainda pode enviar um CSV abaixo.',
      });
    } finally {
      if (idAtual === reqIdRef.current) setCarregando(false);
    }
  }

  // Busca os focos do 156 automaticamente ao abrir a página
  useEffect(() => {
    carregarFocosApi();
  }, []);

  // Inicializa o mapa MapLibre preservando zoom e posição ao trocar de tema
  useEffect(() => {
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: ESTILOS[tema],
      center: cameraRef.current.center,
      zoom: cameraRef.current.zoom,
      bearing: cameraRef.current.bearing,
      pitch: cameraRef.current.pitch,
    });

    map.addControl(new maplibregl.NavigationControl(), 'top-right');
    map.addControl(new maplibregl.FullscreenControl(), 'top-right');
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

    map.on('click', 'camada-focos-lixo', (e) => {
      const coords = e.features[0].geometry.coordinates.slice();
      const { volume_estimado, categoria_rotulo, servicos } = e.features[0].properties;
      new maplibregl.Popup({ className: 'popup-foco' })
        .setLngLat(coords)
        .setHTML(
          `<div class="popup-foco-conteudo">
            <strong>${categoria_rotulo}</strong><br/>
            <b>${volume_estimado}</b> chamado(s) agrupado(s) neste raio de ~11 m.<br/>
            <span class="popup-foco-servicos">${servicos}</span>
          </div>`
        )
        .addTo(map);
    });

    map.on('mouseenter', 'camada-focos-lixo', () => { map.getCanvas().style.cursor = 'pointer'; });
    map.on('mouseleave', 'camada-focos-lixo', () => { map.getCanvas().style.cursor = ''; });

    return () => {
      cameraRef.current = {
        center: map.getCenter(),
        zoom: map.getZoom(),
        bearing: map.getBearing(),
        pitch: map.getPitch(),
      };
      map.remove();
      mapRef.current = null;
    };
  }, [tema]);

  // Liga/desliga camadas territoriais e filtros de categoria
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.isStyleLoaded()) return;

    if (map.getLayer('camada-bairros')) {
      map.setLayoutProperty('camada-bairros', 'visibility', mostrarBairros ? 'visible' : 'none');
    }
    if (map.getLayer('camada-faixas')) {
      map.setLayoutProperty('camada-faixas', 'visibility', mostrarCanais ? 'visible' : 'none');
    }
    if (map.getLayer('camada-focos-lixo')) {
      map.setFilter('camada-focos-lixo', ['in', ['get', 'categoria'], ['literal', categoriasAtivas]]);
    }
  }, [mostrarBairros, mostrarCanais, categoriasAtivas]);

  function alternarCategoria(id) {
    setCategoriasAtivas((atual) =>
      atual.includes(id) ? atual.filter((item) => item !== id) : [...atual, id]
    );
  }

  function aoEscolherCsv(ev) {
    const arquivo = ev.target.files?.[0];
    if (!arquivo) return;

    reqIdRef.current += 1; // cancela qualquer resposta pendente da API
    setCarregando(true);
    setStatus({ ok: false, texto: `Processando ${arquivo.name}...` });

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
          if (isNaN(lat) || isNaN(lon)) return;

          const resultado = classificarServico(linha.SERVICO_DESCRICAO);
          if (!resultado.valido) return;

          const chave = `${lat.toFixed(4)},${lon.toFixed(4)}`;
          if (!agrupados[chave]) {
            agrupados[chave] = {
              lat,
              lon,
              volume: 0,
              contagemCat: {},
              contagemServ: {},
            };
          }

          const foco = agrupados[chave];
          foco.volume += 1;
          foco.contagemCat[resultado.categoria] = (foco.contagemCat[resultado.categoria] || 0) + 1;
          foco.contagemServ[resultado.nomeFormatado] =
            (foco.contagemServ[resultado.nomeFormatado] || 0) + 1;
          validos++;
        });

        const rotulosPorId = Object.fromEntries(CATEGORIAS.map((c) => [c.id, c.rotulo]));

        focosGeoRef.current = {
          type: 'FeatureCollection',
          features: Object.values(agrupados).map((f) => {
            const categoriaPrincipal = Object.entries(f.contagemCat).sort((a, b) => b[1] - a[1])[0][0];
            const nivel = nivelPorVolume(f.volume);
            const servicosFormatados = Object.entries(f.contagemServ)
              .sort((a, b) => b[1] - a[1])
              .slice(0, 3)
              .map(([nome, qtd]) => (qtd > 1 ? `${nome} (${qtd})` : nome))
              .join(' · ');

            return {
              type: 'Feature',
              geometry: { type: 'Point', coordinates: [f.lon, f.lat] },
              properties: {
                volume_estimado: f.volume,
                categoria: categoriaPrincipal,
                categoria_rotulo: rotulosPorId[categoriaPrincipal],
                icone: `${categoriaPrincipal}-${nivel}`,
                servicos: servicosFormatados,
              },
            };
          }),
        };

        setAnoSelecionado('custom');
        if (mapRef.current?.isStyleLoaded()) aplicarCamadas(mapRef.current);

        setStatus({
          ok: true,
          texto: `${validos.toLocaleString('pt-BR')} chamados (${arquivo.name}) agrupados em ${Object.keys(agrupados).length.toLocaleString('pt-BR')} focos.`,
        });
        setCarregando(false);
        ev.target.value = '';
      },
    });
  }

  return (
    <div className="mapa-shell">
      <aside className="mapa-painel" aria-label="Controles e legenda do mapa">
        <div className="painel-bloco">
          <h2>1. Base de chamados</h2>

          {anosDisponiveis.length > 0 && (
            <div className="seletor-periodo">
              <label htmlFor="periodo-156">Período (Central 156)</label>
              <select
                id="periodo-156"
                value={anoSelecionado}
                disabled={carregando}
                onChange={(e) => carregarFocosApi(e.target.value)}
              >
                {anosDisponiveis.map((ano) => (
                  <option key={ano} value={ano}>
                    {ano}
                  </option>
                ))}
                {anosDisponiveis.length > 1 && (
                  <option value="todos">Todos os anos</option>
                )}
                {anoSelecionado === 'custom' && (
                  <option value="custom" disabled>
                    Arquivo CSV manual
                  </option>
                )}
              </select>
            </div>
          )}

          <div className={`status-mapa${status.ok ? ' ok' : ''}`} style={{ marginTop: 10 }}>
            {status.texto}
          </div>

          <details className="upload-manual">
            <summary>Carregar outro CSV manualmente</summary>
            <div className="upload-box" style={{ marginTop: 8 }}>
              <label htmlFor="csv-156">Tabela do 156 (.csv)</label>
              <input id="csv-156" type="file" accept=".csv" onChange={aoEscolherCsv} />
            </div>
          </details>
        </div>

        <div className="painel-bloco">
          <h2>2. Tipos de serviço (símbolo)</h2>
          <div className="camadas-lista">
            {CATEGORIAS.map((cat) => (
              <label key={cat.id} className="camada-toggle">
                <input
                  type="checkbox"
                  checked={categoriasAtivas.includes(cat.id)}
                  onChange={() => alternarCategoria(cat.id)}
                />
                <IconeForma forma={cat.forma} />
                <span>{cat.rotulo}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="painel-bloco">
          <h2>3. Camadas do território</h2>
          <div className="camadas-lista">
            <label className="camada-toggle">
              <input type="checkbox" checked={mostrarCanais} onChange={(e) => setMostrarCanais(e.target.checked)} />
              <span className="legenda-linha" style={{ background: '#267f91' }} />
              <span>Faixas marginais (rios e canais)</span>
            </label>
            <label className="camada-toggle">
              <input type="checkbox" checked={mostrarBairros} onChange={(e) => setMostrarBairros(e.target.checked)} />
              <span>Limites dos bairros do Recife</span>
            </label>
          </div>
        </div>

        <div className="painel-bloco">
          <h2>4. Recorrência (cor e tamanho)</h2>
          <p style={{ marginBottom: 10 }}>
            Cada símbolo agrupa chamados em um raio de ~11 metros. Quanto maior e mais escuro, mais recorrente é o foco.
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
          </div>
        </div>
      </aside>

      <div className="mapa-canvas-wrap">
        <div ref={containerRef} className="mapa-canvas" />
      </div>
    </div>
  );
}