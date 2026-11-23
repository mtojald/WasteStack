// Contas e conclusões que mais de um bloco usa, tiradas só da resposta da API.
// Nada aqui é número fixo: se o pipeline mudar um valor, a conclusão acompanha
// (por exemplo, qual RPA tem a maior lacuna de rede).

const media = (lista) => lista.reduce((s, v) => s + v, 0) / lista.length;

export function derivar(dados) {
  const t = dados.temas;
  const c = t.central156;
  const fila = c.fila_drenagem;
  const filaTotal = fila.abertos + fila.parados;
  const porRpa = t.coleta.drenagem_por_rpa;

  // Fig. 05.1 e resumo: a RPA com mais hexágonos sem rede cadastrada e as RPAs com mais pedidos sem atendimento
  const rpaLacuna = porRpa.reduce((a, b) => (b.pct_sem_drenagem > a.pct_sem_drenagem ? b : a));
  const demaisSemRede = porRpa.filter((r) => r.rpa !== rpaLacuna.rpa).map((r) => r.pct_sem_drenagem);
  const mediaNaoAtendido = media(porRpa.map((r) => r.pct_nao_atendido));
  const rpasAtendimento = porRpa.filter((r) => r.pct_nao_atendido > mediaNaoAtendido).map((r) => r.rpa);

  // Fig. 06.1: regime territorial × prioridade
  const reg = t.morros.regime_prioridade;
  const parte = (regime, chave) => (100 * reg.por_regime[regime][chave]) / reg.totais[chave];
  const regimeCritico = Object.keys(reg.por_regime)
    .reduce((a, b) => (parte(b, 'acima_limiar') > parte(a, 'acima_limiar') ? b : a));

  return {
    t,
    filaTotal,
    pctParados: (100 * fila.parados) / filaTotal,
    pctDrenagemDoRecorte: (100 * c.por_categoria.drenagem) / c.recorte,
    vezesDrenagem: Math.round(c.mediana_dias.drenagem / c.mediana_dias.lixo),
    drenagemSobreLixo: (100 * c.por_categoria.drenagem) / c.por_categoria.lixo,
    pctLimpezaNoTotal: (100 * c.recorte) / c.total,
    rpaLacuna,
    demaisSemRede: [Math.min(...demaisSemRede), Math.max(...demaisSemRede)],
    rpasAtendimento,
    parteRegime: parte,
    regimeCritico,
    economia: (porcento) => (t.orcamento.limpeza_valor * porcento) / 100,
    // "parados" = pedidos que não se movem no arquivo do último ano (vêm dos anos anteriores do período)
    anosParados: `${c.periodo_inicio.slice(-4)}–${Number(c.periodo_fim.slice(-4)) - 1}`,
    // tamanho médio do hexágono da grade H3 (km²), para os rótulos
    hexKm2: String(t.territorio.hexagono_km2 ?? '').replace('.', ','),
  };
}
