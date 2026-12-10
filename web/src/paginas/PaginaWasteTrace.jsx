import MapaWasteTrace from '../componentes/MapaWasteTrace.jsx';

export default function PaginaWasteTrace({ tema, aoVoltarHub }) {
  return (
    <main className="container">
      {/* HIGHLIGHT PRINCIPAL: MAPA */}
      <section id="mapa" className="hero-mapa">
        <div className="hero-cabecalho">
          <div>
            <button type="button" className="btn-voltar-hub" onClick={aoVoltarHub}>
              ← Voltar para a WasteStack
            </button>
            <h1>Mapa interativo de focos de lixo no Recife</h1>
            <p>
              Transformamos planilhas públicas complexas da Central 156 em um mapa fácil de explorar.
              Veja onde os pedidos de limpeza, retirada de entulho e cuidados com canais se repetem na
              cidade — e onde o acúmulo vira risco de alagamento.
            </p>
          </div>
        </div>

        <MapaWasteTrace tema={tema} />
      </section>

      {/* REPERTÓRIO E TRADUÇÃO DOS DADOS */}
      <div className="secoes-repertorio">
        <section id="como-ler" className="secao-card">
          <p className="secao-tag">Entenda o mapa</p>
          <h2>Por que criamos o WasteTrace?</h2>
          <p className="secao-intro">
            Os dados abertos da prefeitura reúnem dezenas de milhares de chamados espalhados em tabelas
            difíceis de ler. O WasteTrace filtra automaticamente os registros ligados a resíduos — como
            entulho, limpeza de canais, capinação, pontos críticos e falhas de coleta — e os agrupa no
            mapa para que qualquer pessoa enxergue padrões em segundos.
          </p>

          <div className="grid-duas">
            <div className="caixa-info">
              <h3>Agir antes da chuva, não depois do estrago</h3>
              <p>
                Hoje a limpeza urbana costuma trabalhar no modo "apagar incêndio": limpa o canal ou o
                bueiro só depois que ele já entupiu. Ao mostrar onde o lixo volta a se acumular toda
                semana, o mapa ajuda a antecipar o problema — é o que chamamos de{' '}
                <strong>gestão preventiva</strong>.
              </p>
            </div>
            <div className="caixa-info">
              <h3>Como ler os símbolos em 5 segundos</h3>
              <p>
                No mapa, cada ponto conta duas histórias: a <strong>forma do símbolo</strong> indica o
                tipo de problema (gota para canais, triângulo para ponto crítico, círculo para entulho,
                por exemplo), enquanto o <strong>tamanho e a cor</strong> mostram quantas vezes o mesmo
                local (~11 metros) recebeu chamados. Clique em qualquer ícone para ver os detalhes.
              </p>
            </div>
          </div>
        </section>

        <section id="dados" className="secao-card">
          <p className="secao-tag">O problema em números</p>
          <h2>Por que o lixo urbano é urgente no Recife e no Brasil</h2>
          <p className="secao-intro">
            Os pontos no mapa não são casos isolados. Eles fazem parte de um desafio estrutural que
            custa milhões por ano aos cofres públicos e trava a reciclagem no país.
          </p>

          <div className="grid-kpis grid-kpis-3">
            <div className="kpi alerta">
              <span className="kpi-valor">+44 mil t</span>
              <span className="kpi-rotulo">retiradas dos 99 canais do Recife em 2025</span>
              <span className="kpi-fonte">Prefeitura do Recife / Emlurb</span>
            </div>
            <div className="kpi alerta">
              <span className="kpi-valor">R$ 8,5 mi</span>
              <span className="kpi-rotulo">gastos por ano só na limpeza de canais</span>
              <span className="kpi-fonte">Prefeitura do Recife (2026)</span>
            </div>
            <div className="kpi alerta">
              <span className="kpi-valor">Até 15 t/mês</span>
              <span className="kpi-rotulo">de lixo recolhidas em trechos críticos do Rio Capibaribe</span>
              <span className="kpi-fonte">Levantamento local / limpeza urbana</span>
            </div>
            <div className="kpi">
              <span className="kpi-valor">~980 t</span>
              <span className="kpi-rotulo">retidas por ecobarreiras (redes flutuantes nos rios) em 2025</span>
              <span className="kpi-fonte">Prefeitura do Recife / Emlurb</span>
            </div>
            <div className="kpi">
              <span className="kpi-valor">40,3%</span>
              <span className="kpi-rotulo">dos 81,6 mi t de lixo no Brasil vão para locais inadequados</span>
              <span className="kpi-fonte">ABREMA · Panorama 2024</span>
            </div>
            <div className="kpi">
              <span className="kpi-valor">8,7%</span>
              <span className="kpi-rotulo">é a fatia do lixo urbano reciclada de fato no país</span>
              <span className="kpi-fonte">Panorama nacional · baixa rastreabilidade</span>
            </div>
          </div>
        </section>

        <section id="impacto" className="secao-card">
          <p className="secao-tag">Impacto real</p>
          <h2>Quem sente na pele — e como o WasteTrace ajuda</h2>
          <p className="secao-intro">
            Recife é uma cidade plana, cortada por rios e canais. Quando o lixo fica na rua, a primeira
            chuva forte leva tudo para a água. Nossa plataforma foi pensada para conectar quem vive o
            problema a quem tem o poder de resolvê-lo.
          </p>

          <div className="grid-duas">
            <div className="caixa-info">
              <h3>Moradores e comunidades</h3>
              <p>
                Lixo acumulado entope bueiros, agrava alagamentos e aumenta riscos à saúde. Com o mapa,
                qualquer cidadão acompanha a situação do próprio bairro de forma transparente, sem
                precisar decifrar planilhas técnicas.
              </p>
            </div>
            <div className="caixa-info">
              <h3>Comércio local e pesca artesanal</h3>
              <p>
                Em polos movimentados (como feiras e mercados), resíduos expostos geram mau cheiro e
                afastam clientes. Nos estuários, o plástico acumulado danifica redes e prejudica a renda
                de pescadores artesanais.
              </p>
            </div>
            <div className="caixa-info">
              <h3>Prefeituras e cooperativas de reciclagem</h3>
              <p>
                Em vez de caminhões rodando em rotas fixas "às cegas" ou barreiras flutuantes que se
                rompem na chuva, gestores públicos passam a priorizar pontos crônicos — e cooperativas
                ganham fluxo mais organizado de recicláveis.
              </p>
            </div>
            <div className="caixa-info">
              <h3>Empresas com metas ambientais</h3>
              <p>
                Indústrias e grandes marcas precisam provar por lei que recolhem e destinam corretamente
                suas embalagens (a chamada <strong>logística reversa</strong>). Dados rastreáveis
                ajudam a comprovar metas ambientais (<strong>ESG</strong>) de verdade, sem chute.
              </p>
            </div>
          </div>
        </section>

        <section id="processo" className="secao-card">
          <p className="secao-tag">Próximos passos da WasteStack</p>
          <h2>Do mapa aberto à gestão inteligente da cidade</h2>
          <p className="secao-intro">
            O WasteTrace é o primeiro passo da nossa meta para 2028: monitorar continuamente os pontos
            críticos de descarte irregular do Recife e reduzir em 15% o volume de resíduos que chega
            aos canais nesses locais.
          </p>

          <div className="passos-grid">
            <div className="passo">
              <span className="passo-num">1</span>
              <h3>Mapear pontos críticos</h3>
              <p>Identificar onde, quanto e com que frequência o descarte irregular se repete.</p>
            </div>
            <div className="passo">
              <span className="passo-num">2</span>
              <h3>Cruzar informações</h3>
              <p>Juntar chamados do 156, proximidade de canais, histórico de chuvas e coleta.</p>
            </div>
            <div className="passo">
              <span className="passo-num">3</span>
              <h3>Antecipar gargalos</h3>
              <p>Trocar rotas fixas por coleta priorizada nos pontos com maior chance de acúmulo.</p>
            </div>
            <div className="passo">
              <span className="passo-num">4</span>
              <h3>Validar nas ruas</h3>
              <p>Testar clareza e utilidade do mapa com moradores, gestores e equipes de campo.</p>
            </div>
            <div className="passo">
              <span className="passo-num">5</span>
              <h3>Apoiar decisões</h3>
              <p>Gerar relatórios confiáveis para prefeituras economizarem e empresas comprovarem reciclagem.</p>
            </div>
          </div>
        </section>

        <section id="fontes" className="secao-card secao-fontes">
          <p className="secao-tag">Transparência</p>
          <h2>De onde vêm esses dados?</h2>
          <ul className="lista-fontes">
            <li>
              <strong>Central 156 · Dados Abertos do Recife:</strong> registros públicos de solicitações
              de limpeza urbana, entulho, capinação, canais e coleta (Emlurb).
            </li>
            <li>
              <strong>Camadas territoriais do Recife:</strong> limites oficiais dos bairros e faixas
              marginais de rios e canais para mostrar a proximidade da água.
            </li>
            <li>
              <strong>ABREMA (Panorama dos Resíduos Sólidos 2024):</strong> dados nacionais sobre
              geração, coleta e destinação inadequada de lixo urbano.
            </li>
            <li>
              <strong>Política Nacional de Resíduos Sólidos (Lei nº 12.305/2010):</strong> marco legal
              que define regras de rastreamento, reciclagem e responsabilidade compartilhada no Brasil.
            </li>
          </ul>
        </section>
      </div>
    </main>
  );
}