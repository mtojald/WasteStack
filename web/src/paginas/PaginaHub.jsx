import logoBranca from '../componentes/Logo1Transparente.svg';
import logoPreta from '../componentes/Logo1TransparenteP.svg';

const FOTOS_EQUIPE = import.meta.glob('../assets/equipe/*.{png,jpg,jpeg,webp,PNG,JPG,JPEG,WEBP}', {
  eager: true,
  import: 'default',
});

function fotoDoMembro(id) {
  const encontrada = Object.entries(FOTOS_EQUIPE).find(([caminho]) => {
    const nomeArquivo = caminho.split('/').pop().split('.')[0].toLowerCase();
    return nomeArquivo === id;
  });
  return encontrada ? encontrada[1] : null;
}

const EQUIPE = [
  { id: 'bpol', nome: 'Breno Pereira de Oliveira Lima', papel: 'Data Analyst', email: 'bpol@cesar.school', iniciais: 'BP' },
  { id: 'dlc', nome: 'Davi de Lucena Costa', papel: 'FrontEnd Developer & Design Engineer', email: 'dlc@cesar.school', iniciais: 'DL' },
  { id: 'dpr', nome: 'Dávila Peixoto Reis', papel: 'BackEnd Developer', email: 'dpr@cesar.school', iniciais: 'DR' },
  { id: 'dfm', nome: 'Diego Ferreira Magnata', papel: 'Software Architect', email: 'dfm@cesar.school', iniciais: 'DM' },
  { id: 'jppc', nome: 'João Pedro Patriota Carvalho', papel: 'Data Engineer', email: 'jppc@cesar.school', iniciais: 'JC' },
  { id: 'jppp', nome: 'João Pedro Pessôa Primo', papel: 'Full Stack Developer & QA Tester', email: 'jppp@cesar.school', iniciais: 'JP' },
  { id: 'mtd', nome: 'Miguel Tojal Duarte', papel: 'Software & DevOps Engineer', email: 'mtd@cesar.school', iniciais: 'MT' },
  { id: 'wmsn', nome: 'Walter Maia Santiago Neto', papel: 'Documenter', email: 'wmsn@cesar.school', iniciais: 'WM' },
];

const EMAILS_GRUPO = EQUIPE.map((m) => m.email).join(',');

export default function PaginaHub({ tema, aoAbrirWasteTrace }) {
  const logoAtual = tema === 'escuro' ? logoBranca : logoPreta;

  return (
    <main className="container hub-container">
      {/* ABERTURA COM LOCKUP COMPLETO DA MARCA */}
      <section id="inicio" className="hub-marca-hero">
        <div className="hub-lockup hub-lockup-compacto">
          <img
            src={logoAtual}
            alt="Símbolo da WasteStack"
            width="1282"
            height="1133"
            className="hub-lockup-icone"
          />
          <h1 className="hub-lockup-titulo">WASTESTACK</h1>
          <p className="hub-lockup-slogan">Sua Gestão de Resíduos Mais Inteligente</p>
        </div>

        <div className="hub-hero hub-hero-abaixo">
          <div className="hub-hero-texto">
            <span className="hub-badge">Cleantech · Recife, PE</span>
            <p className="hub-lead">
              A <strong>WasteStack</strong> transforma dados espalhados do Recife em inteligência
              prática — ajudando prefeituras, empresas e cidadãos a agirem antes que o lixo chegue
              aos bueiros, canais e rios.
            </p>
            <div className="hub-acoes">
              <button type="button" className="btn-primario" onClick={aoAbrirWasteTrace}>
                Explorar o WasteTrace →
              </button>
              <a href="#proposito" className="btn-secundario">
                Conhecer a iniciativa
              </a>
            </div>
          </div>

          <aside className="hub-destaque-card" aria-label="Resumo da proposta">
            <p className="secao-tag">Nossa tese</p>
            <h2>"Antecipar é o produto."</h2>
            <p>
              Em vez de esperar o canal entupir para acionar equipes de emergência, cruzamos registros
              públicos e mapas do território para apontar onde o acúmulo se repete.
            </p>
            <div className="hub-mini-stats">
              <div>
                <strong>B2G</strong>
                <span>Prefeituras e limpeza urbana</span>
              </div>
              <div>
                <strong>B2B</strong>
                <span>Logística reversa e ESG</span>
              </div>
              <div>
                <strong>2028</strong>
                <span>Meta: -15% de lixo nos canais críticos</span>
              </div>
            </div>
          </aside>
        </div>
      </section>

      {/* GOLDEN CIRCLE: POR QUÊ -> COMO -> O QUÊ */}
      <section id="proposito" className="secao-card">
        <p className="secao-tag">Nosso propósito</p>
        <h2>Por que a WasteStack existe?</h2>
        <p className="secao-intro">
          Partimos de uma convicção simples antes de escolher qualquer ferramenta: tecnologia só faz
          sentido quando melhora a vida real de quem mora e trabalha na cidade.
        </p>

        <div className="golden-grid">
          <article className="golden-card golden-porque">
            <span className="golden-etapa">01 · Por quê?</span>
            <h3>Cidades não precisam conviver com enchentes evitáveis</h3>
            <p>
              Nenhuma população deveria aceitar ruas sujas, canais entupidos e prejuízos a cada chuva
              forte como algo normal. Viemos para enfrentar o acúmulo de lixo no Recife usando a
              tecnologia como aliada e mudar a forma como a cidade lida com seus resíduos.
            </p>
          </article>

          <article className="golden-card golden-como">
            <span className="golden-etapa">02 · Como?</span>
            <h3>Trocando o "apagar incêndio" pela prevenção com dados</h3>
            <p>
              Unimos análise de dados, mapas interativos e parceria entre poder público, setor privado
              e sociedade. Assim, a limpeza urbana deixa de depender apenas de rotas fixas e passa a
              priorizar os pontos críticos antes do colapso.
            </p>
          </article>

          <article className="golden-card golden-oque">
            <span className="golden-etapa">03 · O quê?</span>
            <h3>Ferramentas inteligentes para monitorar e gerir resíduos</h3>
            <p>
              Desenvolvemos soluções digitais de monitoramento, mapeamento de recorrência e
              rastreabilidade de resíduos — começando pelo software aberto ao público e evoluindo para
              rotas inteligentes, relatórios ambientais confiáveis e futura automação.
            </p>
          </article>
        </div>
      </section>

      {/* NOSSOS PRODUTOS (MVP ATUAL) */}
      <section id="produtos" className="secao-card">
        <p className="secao-tag">Nossos produtos</p>
        <h2>Conheça o WasteTrace, nosso MVP no ar</h2>
        <p className="secao-intro">
          Hoje, toda a nossa energia está concentrada em entregar um primeiro produto útil, simples de
          entender e testado com dados reais do Recife.
        </p>

        <div className="produto-destaque">
          <div className="produto-info">
            <div className="produto-topo-tags">
              <span className="tag-status">MVP ativo · Recife</span>
              <span className="tag-categoria">Mapa interativo de resíduos</span>
            </div>
            <h3>WasteTrace</h3>
            <p>
              O WasteTrace traduz planilhas técnicas da Central 156 em um mapa visual que qualquer
              pessoa consegue ler em segundos. Ele mostra não só <strong>onde</strong> o lixo se
              acumula, mas <strong>que tipo de serviço</strong> é mais pedido e <strong>com que
              frequência</strong> o problema volta a acontecer perto dos rios e canais.
            </p>

            <ul className="produto-lista">
              <li>5 símbolos distintos por categoria (entulho, canais, ponto crítico, capinação e coleta).</li>
              <li>Escala visual de recorrência que separa casos isolados de pontos crônicos.</li>
              <li>Sobreposição das faixas marginais de rios, canais e limites dos bairros.</li>
              <li>Modo claro/escuro sincronizado, tela cheia e explicações em linguagem simples.</li>
            </ul>

            <div className="produto-cta">
              <button type="button" className="btn-primario" onClick={aoAbrirWasteTrace}>
                Abrir o WasteTrace agora →
              </button>
            </div>
          </div>

          <div className="produto-roadmap">
            <h4>O que vem depois na plataforma</h4>
            <p>
              Hoje o mapa é aberto para qualquer pessoa explorar sem cadastro. Nas próximas etapas,
              o WasteTrace evolui para o que chamamos de <em>"um mapa colaborativo que guia a limpeza urbana em tempo real"</em>:
            </p>
            <ul>
              <li>
                <strong>Perfis Cidadão e Gestor:</strong> contas para moradores reportarem e
                confirmarem focos de lixo com pontuação, além de um painel dedicado para prefeituras
                priorizarem e acompanharem demandas.
              </li>
              <li>
                <strong>Rotas preditivas:</strong> sugerir onde a coleta deve atuar primeiro antes das
                chuvas.
              </li>
              <li>
                <strong>Rastreabilidade para empresas:</strong> dados auditáveis para comprovar metas
                ambientais e logística reversa (ESG).
              </li>
              <li>
                <strong>Sensores em campo:</strong> futura conexão com equipamentos e lixeiras
                inteligentes para monitoramento contínuo.
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* QUEM SOMOS */}
      <section id="equipe" className="secao-card">
        <p className="secao-tag">Quem somos</p>
        <h2>O time por trás da WasteStack</h2>
        <p className="secao-intro">
          Somos o <strong>Grupo 9</strong>, estudantes de Ciência da Computação da{' '}
          <strong>CESAR School</strong> (Recife, PE) combinando engenharia de dados, desenvolvimento
          de software, design e qualidade para tirar soluções urbanas do papel.
        </p>

        <div className="equipe-grid">
          {EQUIPE.map((membro) => {
            const foto = fotoDoMembro(membro.id);
            return (
              <div key={membro.id} className="membro-card">
                {foto ? (
                  <img
                    src={foto}
                    alt={`Foto de ${membro.nome}`}
                    className="membro-foto"
                    loading="lazy"
                  />
                ) : (
                  <div className="membro-avatar" aria-hidden="true">
                    {membro.iniciais}
                  </div>
                )}

                <div className="membro-dados">
                  <strong>{membro.nome}</strong>
                  <span className="membro-papel">{membro.papel}</span>
                  <a href={`mailto:${membro.email}`} className="membro-email">
                    {membro.email}
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* CONTATO */}
      <section id="contato" className="secao-card secao-contato">
        <p className="secao-tag">Fale com a gente</p>
        <h2>Quer testar, colaborar ou levar a WasteStack para sua operação?</h2>
        <p className="secao-intro">
          Estamos em fase de validação no Recife e abertos a conversas com gestores públicos,
          empresas, cooperativas de reciclagem, pesquisadores e moradores. Você pode falar direto com
          qualquer integrante acima ou enviar uma mensagem para toda a equipe.
        </p>

        <div className="contato-grid">
          <a
            href={`mailto:${EMAILS_GRUPO}?subject=Contato%20-%20WasteStack`}
            className="contato-card"
          >
            <span className="contato-tipo">E-mail direto</span>
            <strong>Escrever para a equipe</strong>
            <p>Abre seu aplicativo de e-mail com os 8 integrantes do Grupo 9 (CESAR School) em cópia.</p>
          </a>

          <a
            href="https://github.com/mtojald/WasteStack"
            target="_blank"
            rel="noreferrer"
            className="contato-card"
          >
            <span className="contato-tipo">Código aberto e dados</span>
            <strong>GitHub · WasteStack</strong>
            <p>Acompanhe a evolução técnica, o pipeline de dados abertos e a documentação do projeto.</p>
          </a>

          <a
            href="https://sites.google.com/cesar.school/wastestack"
            target="_blank"
            rel="noreferrer"
            className="contato-card"
          >
            <span className="contato-tipo">Diário do projeto</span>
            <strong>Portal institucional (CESAR School)</strong>
            <p>Veja nossa jornada completa de imersão, ideação, prototipação e validação no Recife.</p>
          </a>
        </div>
      </section>
    </main>
  );
}