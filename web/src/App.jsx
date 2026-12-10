import { useEffect, useState } from 'react';
import MapaWasteTrace from './componentes/MapaWasteTrace.jsx';
import logoWasteStack from './componentes/Logo1Transparente.svg';

const CHAVE_TEMA = 'wastestack-tema';

function temaInicial() {
  const salvo = window.localStorage.getItem(CHAVE_TEMA);
  if (salvo === 'claro' || salvo === 'escuro') return salvo;
  const hora = new Date().getHours();
  return hora >= 6 && hora <= 18 ? 'claro' : 'escuro';
}

export default function App() {
  const [tema, setTema] = useState(temaInicial);

  useEffect(() => {
    document.title = 'WasteTrace · Radar de Focos de Lixo do Recife (WasteStack)';
  }, []);

  useEffect(() => {
    window.localStorage.setItem(CHAVE_TEMA, tema);
  }, [tema]);

  const alternarTema = () => setTema((atual) => (atual === 'claro' ? 'escuro' : 'claro'));

  return (
    <div className="app-wastetrace" data-tema={tema}>
      <header className="topbar">
        <div className="topbar-inner">
          <div className="marca">
            <img src={logoWasteStack} alt="Logo WasteStack" className="marca-logo-img" />
            <div className="marca-titulo">
              <strong>WasteTrace</strong>
              <span>MVP · WasteStack Cleantech</span>
            </div>
          </div>

          <nav className="nav-links" aria-label="Navegação principal">
            <a href="#mapa">Mapa interativo</a>
            <a href="#como-ler">Por que este mapa existe</a>
            <a href="#dados">Dados do Recife</a>
            <a href="#processo">Como funciona</a>
          </nav>

          <div className="topbar-acoes">
            <button
              type="button"
              role="switch"
              aria-checked={tema === 'escuro'}
              aria-label={tema === 'claro' ? 'Ativar modo escuro' : 'Ativar modo claro'}
              title={tema === 'claro' ? 'Ativar modo escuro' : 'Ativar modo claro'}
              className="toggle-tema"
              onClick={alternarTema}
            >
              <span className="toggle-icone toggle-sol" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
                </svg>
              </span>

              <span className="toggle-icone toggle-lua" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                </svg>
              </span>

              <span className="toggle-bolinha" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <main className="container">
        {/* HIGHLIGHT PRINCIPAL: MAPA */}
        <section id="mapa" className="hero-mapa">
          <div className="hero-cabecalho">
            <div>
              <h1>Mapa interativo de focos de lixo no Recife</h1>
              <p>
                Traduzimos tabelas densas dos serviços públicos de limpeza urbana (Central 156 e camadas
                territoriais) em um mapa acessível para cidadãos e gestores acompanharem onde o acúmulo de
                resíduos se repete — especialmente perto dos canais e rios da cidade.
              </p>
            </div>
          </div>

          <MapaWasteTrace tema={tema} />
        </section>

        {/* REPERTÓRIO E TRADUÇÃO DOS DADOS */}
        <div className="secoes-repertorio">
          <section id="como-ler" className="secao-card">
            <p className="secao-tag">Tradução dos dados</p>
            <h2>Por que criamos o WasteTrace?</h2>
            <p className="secao-intro">
              Bases governamentais como a da Central 156 reúnem dezenas de milhares de linhas em planilhas
              técnicas difíceis de interpretar. O WasteTrace filtra registros ligados a descarte irregular
              (entulho, lixo, limpeza e capinação) e os agrupa geograficamente para revelar padrões visíveis
              a qualquer pessoa.
            </p>

            <div className="grid-duas">
              <div className="caixa-info">
                <h3>Do modelo reativo para o preventivo</h3>
                <p>
                  Hoje a limpeza urbana costuma agir depois que o problema já entupiu bueiros e canais.
                  Mapear a recorrência permite antecipar pontos críticos antes que as chuvas transformem o
                  lixo terrestre em alagamento.
                </p>
              </div>
              <div className="caixa-info">
                <h3>Como interpretar cada ponto</h3>
                <p>
                  Clique em qualquer círculo no mapa para ver quantos chamados foram registrados naquele
                  perímetro (~11 m). Quando um círculo escuro coincide com a faixa azul-petróleo, indica
                  acúmulo crônico em área marginal de rio ou canal.
                </p>
              </div>
            </div>
          </section>

          <section id="dados" className="secao-card">
            <p className="secao-tag">Contexto da pesquisa</p>
            <h2>O cenário dos resíduos em números</h2>
            <p className="secao-intro">
              O mapa conecta-se a um problema estrutural levantado pela equipe WasteStack a partir de dados
              oficiais da Prefeitura do Recife (Emlurb) e do panorama nacional da ABREMA.
            </p>

            <div className="grid-kpis">
              <div className="kpi alerta">
                <span className="kpi-valor">+44 mil t</span>
                <span className="kpi-rotulo">retiradas dos 99 canais do Recife em 2025</span>
                <span className="kpi-fonte">Fonte: Prefeitura do Recife / Emlurb</span>
              </div>
              <div className="kpi alerta">
                <span className="kpi-valor">R$ 8,5 mi</span>
                <span className="kpi-rotulo">investidos por ano na limpeza de canais</span>
                <span className="kpi-fonte">Fonte: Prefeitura do Recife (2026)</span>
              </div>
              <div className="kpi">
                <span className="kpi-valor">~980 t</span>
                <span className="kpi-rotulo">interceptadas por ecobarreiras em 2025</span>
                <span className="kpi-fonte">Fonte: Prefeitura do Recife / Emlurb</span>
              </div>
              <div className="kpi">
                <span className="kpi-valor">40,3%</span>
                <span className="kpi-rotulo">dos 81,6 mi t de resíduos no Brasil com destino inadequado</span>
                <span className="kpi-fonte">Fonte: ABREMA (Panorama 2024)</span>
              </div>
            </div>
          </section>

          <section id="processo" className="secao-card">
            <p className="secao-tag">Visão WasteStack</p>
            <h2>Plano de evolução: do mapa à gestão preditiva</h2>
            <p className="secao-intro">
              Nossa meta até 2028 é cobrir os pontos críticos de descarte irregular do Recife com
              monitoramento contínuo, reduzindo em 15% o volume de resíduos que chega aos canais nesses pontos.
            </p>

            <div className="passos-grid">
              <div className="passo">
                <span className="passo-num">1</span>
                <h3>Mapear pontos críticos</h3>
                <p>Identificar onde, quanto e com que frequência o descarte irregular acontece.</p>
              </div>
              <div className="passo">
                <span className="passo-num">2</span>
                <h3>Cruzar camadas</h3>
                <p>Relacionar chamados do 156, faixas marginais de canais, chuvas e coleta.</p>
              </div>
              <div className="passo">
                <span className="passo-num">3</span>
                <h3>Identificar padrões</h3>
                <p>Priorizar focos de maior recorrência em vez de depender de rotas fixas cegas.</p>
              </div>
              <div className="passo">
                <span className="passo-num">4</span>
                <h3>Validar em campo</h3>
                <p>Testar clareza e utilidade do mapa com moradores e profissionais da área.</p>
              </div>
              <div className="passo">
                <span className="passo-num">5</span>
                <h3>Apoiar decisões</h3>
                <p>Entregar inteligência para o poder público (B2G) e rastreabilidade ESG (B2B).</p>
              </div>
            </div>
          </section>
        </div>
      </main>

      <footer className="rodape">
        WasteTrace · MVP desenvolvido pela equipe WasteStack (CESAR School) · Dados públicos da Prefeitura do Recife e IBGE.
      </footer>
    </div>
  );
}