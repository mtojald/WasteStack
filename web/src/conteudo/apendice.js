// Textos do apêndice para a equipe (auditoria, design system e justificativa dos gráficos).
// São textos editoriais do design; todo número citado neles vem da API (argumento x).
import { br, milhoes, pct } from '../formato.js';

export function conteudoApendice(x, pipeline) {
  const { t } = x;
  const c = t.central156;
  const cb = t.cobertura;
  const m = t.morros;
  const f = t.feiras;
  const umPorCento = milhoes(x.economia(1));
  const valorMi = milhoes(t.orcamento.limpeza_valor);
  const nTemas = Object.keys(t).length;
  const lona = br(m.lona_m2 / 1e6, 2);
  const soLona = m.lona_m2_so_lona != null ? br(m.lona_m2_so_lona / 1e6, 2) : null;

  return {
    achados: [
      { t: `${pipeline?.tabelas_gold ?? '—'} tabelas Gold, ${nTemas} temas públicos`,
        d: 'O resumo do notebook 28 cobre a cidade inteira e também os recortes por RPA, regime, quartil e critério, tirados das saídas gravadas dos notebooks 15 e 20 a 26.' },
      { t: 'Unidades que não se misturam',
        d: 'Chamados, hexágonos H3, faces de quadra, comunidades CIS e km de rede. Cada figura usa uma só unidade, e as lacunas são agrupadas por base.' },
      { t: 'O maior contraste do conjunto',
        d: `Drenagem: ${pct(x.pctDrenagemDoRecorte)} do volume, ${x.vezesDrenagem}× o tempo do lixo e ${br(x.pctParados)}% da fila parada. Por isso foi para o topo.` },
      { t: 'Um resultado que contraria a expectativa',
        d: `O score de prioridade (${pct(cb.teste.score)}) perde para o histórico (${pct(cb.teste.historico)}) e para as ruas (${pct(cb.teste.ruas)}). Ele é mostrado sem enfeite.` },
    ],
    fora: [
      { t: 'Série mensal do 156 por RPA', d: 'base156_desempenho_mensal está marcada “uso local; publicação exige as regras de agregação”.' },
      { t: 'Mapa de pontos ou de ruas do 156',
        d: `As ruas têm publicavel = False, e a precisão por rua é de ~${br(c.localizacao.precisao_rua_m)} m. RPA e regime são a granularidade honesta hoje.` },
      { t: 'Exemplos e missões do app', d: 'app_exemplos_simulados e app_missoes são dados simulados, então ficaram de fora.' },
      { t: 'Rotas sugeridas', d: 'São vizinho mais próximo em linha reta, não rota viária.' },
      { t: `Área de lona (${br(m.lona_m2 / 1e6, 1)} mi m²)`,
        d: soLona
          ? `${lona} mi m² é a área de todas as ações; só as ações de lona somam ${soLona} mi m². Fica de fora até a equipe escolher a medida.`
          : `${lona} mi m² é a área de todas as ações com área registrada; a área só das ações de lona entra quando o notebook 15 for reexecutado. Fica de fora até a equipe escolher a medida.` },
      { t: 'Feiras e mercados', d: `O cadastro é parcial (${br(f.feiras)} feiras, ${br(f.mercados)} mercados) e o efeito sobre os chamados não foi calculado.` },
      { t: 'Efeito das ecoestações (C7)', d: 'Pendente: as coordenadas das unidades novas não foram conferidas.' },
    ],
    hierarquia: [
      { k: 'Primeiros 3 segundos', t: 'Manchete de valor e painel escuro',
        d: `Dinheiro público é o número que qualquer leitor entende sem contexto: R$ ${valorMi} mi abre a página. A mesma frase traz o ${br(c.mediana_dias.drenagem)} dias, o que cria a tensão entre custo e serviço. Um só painel de contraste máximo.` },
      { k: 'Primeiros 10 segundos', t: '4 números em faixa',
        d: `O gargalo (${br(c.mediana_dias.drenagem)} dias) abre a faixa em barro escuro; fila, recorrência e RPA ${x.rpaLacuna.rpa} completam. Quatro é o limite prático da memória de trabalho (Cowan).` },
      { k: 'Primeiros 30 segundos', t: 'Resumo em 3 frases',
        d: 'Valor → gargalo → território. Dá para ler sem gráfico, e cada frase leva ao bloco que a comprova.' },
      { k: 'Scroll', t: 'Do custo ao método',
        d: 'Custo → serviço → lugar → território → relevo → equidade → oferta → limites. O custo vem antes porque faz a pergunta que o resto responde: onde o serviço trava?' },
    ],
    swatches: [
      { nome: 'Papel', hex: '#F6F2EA', papel: 'Fundo da página' }, { nome: 'Papel claro', hex: '#FBF8F2', papel: 'Fundo das figuras' },
      { nome: 'Areia', hex: '#EDE6DA', papel: 'Região de destaque neutra' }, { nome: 'Fio', hex: '#DDD5C7', papel: 'Linhas, bordas e trilhos' },
      { nome: 'Tinta', hex: '#1C1A17', papel: 'Texto e fio de seção' }, { nome: 'Tinta suave', hex: '#6B645A', papel: 'Texto de apoio (5,2:1 a 5,5:1)' },
      { nome: 'Mangue 900', hex: '#1E3A33', papel: 'Painel do orçamento e apêndice' }, { nome: 'Mangue 700', hex: '#2F5D50', papel: 'Volume, oferta, o que existe' },
      { nome: 'Mangue 500', hex: '#5E8A7B', papel: 'Volume secundário' }, { nome: 'Barro 500', hex: '#C4622D', papel: 'Demora, lacuna' },
      { nome: 'Barro 900', hex: '#6E2A14', papel: 'O mais crítico (1 por figura)' }, { nome: 'Ocre 100', hex: '#F3E7CC', papel: 'Método e ressalva' },
    ],
    espacos: [4, 8, 12, 16, 24, 32, 48, 64],
    componentes: [
      { t: 'Cabeçalho de bloco', d: 'Fio de 2 px + número em mono + pergunta em serifa + resposta curta.' },
      { t: 'Figura', d: 'Rótulo “Fig. NN.N” + título-conclusão + gráfico + nota + fonte (só gestor).' },
      { t: 'Barra', d: 'Trilho de 8–12 px, cantos de 2 px, valor em mono na ponta, sem eixo.' },
      { t: 'Célula de matriz', d: 'Rampa sequencial de barro em 6 passos, escala por coluna e número sempre impresso.' },
      { t: 'Faixa de KPI', d: 'Fio superior de tinta e divisórias finas, sem caixas: os números ficam lado a lado como pares.' },
      { t: 'Controles', d: 'Raio de 4–6 px, alvos de 34–44 px e foco de 2 px em barro.' },
    ],
    graficos: [
      { f: '02.1', m: 'Orçamento', n: 'Valor absoluto único', v: 'Número grande + simulação deslizante',
        p: `Um valor único não pede gráfico. A simulação transforma o número em consequência (1% ≈ R$ ${umPorCento} mi) e convida a interagir.` },
      { f: '02.2', m: 'Por morador', n: 'Razão entre dois valores públicos', v: 'Conta exposta, linha a linha', p: 'Mostrar a divisão deixa claro que é escala, e não custo por serviço.' },
      { f: '03.1', m: 'Volume × mediana', n: '3 categorias, 2 medidas', v: 'Barras horizontais emparelhadas na mesma linha',
        p: 'Posição numa escala comum é o canal mais preciso. A linha compartilhada liga volume e tempo sem precisar de legenda.' },
      { f: '03.2–3', m: 'Recorte e fila', n: 'Parte de um todo, 2 a 3 partes', v: 'Barra empilhada 100%', p: 'Comprimento é lido melhor que ângulo, por isso substitui o donut.' },
      { f: '04.1', m: 'Recorrência', n: `Proporção única (${pct(c.pct_recorrencia)})`, v: 'Waffle 10×10', p: `Unidade que se conta (“${Math.round(c.pct_recorrencia)} de 100”), mais concreta que um anel.` },
      { f: '04.2', m: 'Teste de partida', n: 'Ranking de 5 critérios + referência', v: 'Barras ordenadas + linha do acaso', p: 'A ordem mostra o vencedor; a linha tracejada dá a medida de “bom”.' },
      { f: '05.1', m: 'RPA × drenagem', n: '6 regiões × 5 medidas, unidades diferentes', v: 'Mapa coroplético com seletor de medida',
        p: 'Mostra onde cada RPA fica na cidade. Uma medida por vez evita misturar unidades; a cor guia, o número impresso no mapa decide.' },
      { f: '05.2', m: 'Lacunas', n: '% sobre 4 bases diferentes', v: 'Barras agrupadas por base', p: 'Impede comparar faces de quadra com hexágonos.' },
      { f: '06.1', m: 'Regime × prioridade', n: 'Participação vs. base', v: 'Small multiples com a base em cinza',
        p: `A desproporção (${br(x.parteRegime(x.regimeCritico, 'hexagonos'))}% → ${br(x.parteRegime(x.regimeCritico, 'acima_limiar'))}%) aparece sem conta de cabeça.` },
      { f: '06.2', m: 'Defesa Civil', n: 'Ranking de 8 grupos, cauda longa', v: 'Barras horizontais ordenadas', p: 'Rótulos longos ficam legíveis, e a cauda (alagamento) aparece em destaque.' },
      { f: '06.3', m: 'Observado/esperado', n: 'Razão em torno de 1,0', v: 'Dot plot com linha de referência', p: 'Uma razão é posição em torno de 1; uma barra começando no zero enganaria.' },
      { f: '07.1', m: 'Correlação', n: 'Coeficiente único', v: 'Régua de −1 a +1',
        p: `Situa o ${br(cb.correlacao, 2)} no intervalo possível. Um scatter exigiria a tabela por bairro, que não é pública.` },
      { f: '07.2', m: 'Quartis V0', n: '4 grupos ordinais × 4 medidas', v: 'Small multiples alinhados', p: 'A mesma ordem de linhas em todas as colunas permite ler em linha reta.' },
      { f: '08.1', m: 'Materiais', n: 'Ranking de 11 categorias', v: 'Barras ordenadas, cor por escassez', p: 'Mostra onde a oferta some (≤ 5 locais), e não só o topo.' },
    ],
    gestalt: [
      { t: 'Proximidade', d: 'Volume e tempo de cada serviço na mesma linha; os 4 indicadores lado a lado logo abaixo da abertura.' },
      { t: 'Semelhança', d: 'Uma semântica de cor para a página toda: mangue = existe, barro = falta ou demora, barro escuro = o pior, cinza = referência, ocre = método.' },
      { t: 'Região comum', d: 'A linha de drenagem ganha fundo próprio; as lacunas ficam em células por base; o método tem fundo ocre; o apêndice, mangue.' },
      { t: 'Fechamento', d: 'A linha do acaso é tracejada e se interrompe entre as barras: o olho a completa como uma régua contínua.' },
      { t: 'Continuidade', d: 'As matrizes (regime, quartil) e a lista de RPAs ao lado do mapa mantêm a mesma ordem para serem lidas em linha reta.' },
    ],
    ihc: [
      { t: 'Títulos que afirmam', d: 'Cada figura tem um título-conclusão; o usuário lê a resposta antes do gráfico.' },
      { t: 'Perguntas como faro de informação', d: 'Cada bloco abre com a pergunta que um gestor faria; o índice numerado mostra onde se está (reconhecer em vez de lembrar).' },
      { t: 'Revelação progressiva', d: 'Manchete → KPIs → resumo → blocos → método. A fonte técnica só aparece no perfil Gestor.' },
      { t: 'Razão dado-tinta', d: 'Sem grade nem eixo decorativo; valor em mono na ponta da barra; rótulo direto em vez de legenda.' },
      { t: 'Atributos pré-atentivos', d: 'Cada figura tem um só elemento em barro escuro; o tipo grande fica reservado aos números que decidem.' },
      { t: 'Acessibilidade', d: 'Nenhuma informação só pela cor; texto de apoio com contraste ≥ 4,7:1; foco visível; alvos de 34 a 44 px.' },
    ],
  };
}
