import { useEffect, useState } from 'react';
import PaginaHub from './paginas/PaginaHub.jsx';
import PaginaWasteTrace from './paginas/PaginaWasteTrace.jsx';
import logoWasteStack from './componentes/Logo1Transparente.svg';

const CHAVE_TEMA = 'wastestack-tema';

const LINKS_HUB = [
  { id: 'proposito', rotulo: 'Propósito' },
  { id: 'produtos', rotulo: 'Produtos' },
  { id: 'equipe', rotulo: 'Quem somos' },
  { id: 'contato', rotulo: 'Contato' },
];

const LINKS_WASTETRACE = [
  { id: 'mapa', rotulo: 'Mapa' },
  { id: 'como-ler', rotulo: 'Como ler' },
  { id: 'dados', rotulo: 'Números' },
  { id: 'impacto', rotulo: 'Para quem é' },
  { id: 'processo', rotulo: 'Evolução' },
];

function temaInicial() {
  const salvo = window.localStorage.getItem(CHAVE_TEMA);
  if (salvo === 'claro' || salvo === 'escuro') return salvo;
  const hora = new Date().getHours();
  return hora >= 6 && hora <= 18 ? 'claro' : 'escuro';
}

function rotaInicial() {
  return window.location.pathname.startsWith('/wastetrace') ? 'wastetrace' : 'hub';
}

export default function App() {
  const [tema, setTema] = useState(temaInicial);
  const [pagina, setPagina] = useState(rotaInicial);
  const [secaoAtiva, setSecaoAtiva] = useState(() =>
    rotaInicial() === 'wastetrace' ? 'mapa' : ''
  );

  const linksAtuais = pagina === 'hub' ? LINKS_HUB : LINKS_WASTETRACE;

  useEffect(() => {
    document.title =
      pagina === 'wastetrace'
        ? 'WasteTrace · Radar de Focos de Lixo do Recife (WasteStack)'
        : 'WasteStack · Sua Gestão de Resíduos Mais Inteligente';
  }, [pagina]);

  useEffect(() => {
    window.localStorage.setItem(CHAVE_TEMA, tema);
  }, [tema]);

  useEffect(() => {
    const aoMudarHistorico = () => setPagina(rotaInicial());
    window.addEventListener('popstate', aoMudarHistorico);
    return () => window.removeEventListener('popstate', aoMudarHistorico);
  }, []);

  useEffect(() => {
    const lista = pagina === 'hub' ? LINKS_HUB : LINKS_WASTETRACE;
    setSecaoAtiva(pagina === 'wastetrace' ? 'mapa' : '');

    const secoes = lista.map(({ id }) => document.getElementById(id)).filter(Boolean);
    if (!secoes.length) return;

    const observer = new IntersectionObserver(
      (entradas) => {
        const visivel = entradas
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visivel) setSecaoAtiva(visivel.target.id);
      },
      { rootMargin: '-25% 0px -55% 0px', threshold: [0.1, 0.35, 0.6] }
    );

    secoes.forEach((sec) => observer.observe(sec));
    return () => observer.disconnect();
  }, [pagina]);

  function navegar(destino) {
    const caminho = destino === 'wastetrace' ? '/wastetrace' : '/';
    if (window.location.pathname !== caminho) {
      window.history.pushState({}, '', caminho);
    }
    setPagina(destino);
    setSecaoAtiva(destino === 'wastetrace' ? 'mapa' : '');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  const alternarTema = () => setTema((atual) => (atual === 'claro' ? 'escuro' : 'claro'));

  return (
    <div className="app-wastetrace" data-tema={tema}>
      <header className="topbar">
        <div className="topbar-inner">
          <button
            type="button"
            className="marca marca-btn"
            onClick={() => navegar('hub')}
            aria-label="Voltar para a página inicial da WasteStack"
          >
            <img src={logoWasteStack} alt="Logo WasteStack" className="marca-logo-img" />
            <div className="marca-titulo">
              <strong>{pagina === 'wastetrace' ? 'WasteTrace' : 'WasteStack'}</strong>
              <span>{pagina === 'wastetrace' ? 'MVP · WasteStack Cleantech' : 'Cleantech · Recife'}</span>
            </div>
          </button>

          <nav
            className="nav-links"
            aria-label={pagina === 'hub' ? 'Navegação principal' : 'Navegação do WasteTrace'}
          >
            {linksAtuais.map(({ id, rotulo }) => (
              <a
                key={id}
                href={`#${id}`}
                className={secaoAtiva === id ? 'ativo' : ''}
                onClick={() => setSecaoAtiva(id)}
              >
                {rotulo}
              </a>
            ))}
          </nav>

          <div className="topbar-acoes">
            {pagina === 'hub' ? (
              <button
                type="button"
                className="btn-topbar-nav"
                onClick={() => navegar('wastetrace')}
              >
                Abrir WasteTrace →
              </button>
            ) : (
              <button
                type="button"
                className="btn-topbar-nav"
                onClick={() => navegar('hub')}
              >
                ← Sobre a WasteStack
              </button>
            )}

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

      {pagina === 'hub' ? (
        <PaginaHub tema={tema} aoAbrirWasteTrace={() => navegar('wastetrace')} />
      ) : (
        <PaginaWasteTrace tema={tema} aoVoltarHub={() => navegar('hub')} />
      )}

      <footer className="rodape">
        WasteStack · Startup Cleantech desenvolvida pelo Grupo 9 (CESAR School · Recife, PE) · Dados públicos da Prefeitura do Recife e ABREMA.
      </footer>
    </div>
  );
}