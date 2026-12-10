export const CATEGORIAS = [
  { id: 'entulho', rotulo: 'Entulho e remoção', forma: 'circulo' },
  { id: 'canal', rotulo: 'Canais e drenagem', forma: 'gota' },
  { id: 'critico', rotulo: 'Ponto crítico e fiscalização', forma: 'triangulo' },
  { id: 'capinacao', rotulo: 'Capinação e varrição', forma: 'losango' },
  { id: 'coleta', rotulo: 'Coleta e equipamentos', forma: 'quadrado' },
];

export const NIVEIS_COR = {
  baixo: '#f2df91',
  medio: '#bd6246',
  alto: '#a4422f',
  cronico: '#783729',
};

const PALAVRAS_RESIDUO = [
  'ENTULHO', 'LIXO', 'LIMPEZA', 'CAPINACAO',
  'PONTO CRITICO', 'DESCARTE IRREGULAR', 'REMOCAO MECANIZADA',
  'REMOCAO DE PODA', 'COLETA', 'VARRICAO',
  'PAPELEIRA', 'CONTENEDOR', 'CACAMBA', 'PEV',
];

const EXCLUIR = ['PALESTRA', 'DOACAO', 'DANO CAUSADO', 'COQUEIROS'];

// Dicionário exato: corrige acentuação, abreviações e define a categoria
const MAPA_SERVICOS = {
  'REMOCAO DE ENTULHOS': { nome: 'Remoção de entulhos', cat: 'entulho' },
  'REMOCAO MECANIZADA': { nome: 'Remoção mecanizada de resíduos', cat: 'entulho' },
  'REMOCAO DE PODA DO CIDADAO': { nome: 'Remoção de poda do cidadão', cat: 'entulho' },
  'RECLAMACAO LIMPEZA URBANA': { nome: 'Reclamação de limpeza urbana', cat: 'entulho' },

  'LIMPEZA DE CANAL': { nome: 'Limpeza de canal', cat: 'canal' },
  'LIMPEZA DE CANALETA': { nome: 'Limpeza de canaleta', cat: 'canal' },
  'LIMPEZA DE GALERIAS E VALETAS': { nome: 'Limpeza de galerias e valetas', cat: 'canal' },

  'ERRADICACAO PONTO CRITICO LIXO - ACAO SOCIOAMBIENTAL': {
    nome: 'Erradicação de ponto crítico de lixo',
    cat: 'critico',
  },
  'PONTO CRITICO-CATADOR': { nome: 'Ponto crítico (catador)', cat: 'critico' },
  'FISCALIZACAO DE DESCARTE IRREGULAR DE PODA': {
    nome: 'Fiscalização de descarte irregular de poda',
    cat: 'critico',
  },

  'CAPINACAO DE PRACAS AREAS VERD': { nome: 'Capinação de praças e áreas verdes', cat: 'capinacao' },
  'CAPINACAO EM VIA NAO PAVIMENTADA': { nome: 'Capinação em via não pavimentada', cat: 'capinacao' },
  'CAPINACAO EM VIA PAVIMENTADA': { nome: 'Capinação em via pavimentada', cat: 'capinacao' },
  'IMPLANTACAO DE VARRICAO DE VIAS PAVIMENTADA': {
    nome: 'Implantação de varrição em via pavimentada',
    cat: 'capinacao',
  },
  'REGULARIZACAO DE VARRICAO DE VIA OU ESVAZIAR PAPELEIRA': {
    nome: 'Regularização de varrição ou esvaziamento de papeleira',
    cat: 'capinacao',
  },
  'LIMPEZA DE ESCADARIAS': { nome: 'Limpeza de escadarias', cat: 'capinacao' },
  'LIMPEZA DE PRACAS': { nome: 'Limpeza de praças', cat: 'capinacao' },
  'LIMPEZA DE RUAS - EVENTOS': { nome: 'Limpeza de ruas (eventos)', cat: 'capinacao' },

  'REGULARIZAR COLETA DOMICILIAR': { nome: 'Regularização de coleta domiciliar', cat: 'coleta' },
  'REG. COLETA SELETIVA': { nome: 'Regularização de coleta seletiva', cat: 'coleta' },
  'IMP. COLETA SELETIVA': { nome: 'Implantação de coleta seletiva', cat: 'coleta' },
  'IMPLANTACAO DE PEV': { nome: 'Implantação de PEV', cat: 'coleta' },
  'MANUTENCAO EM PEV': { nome: 'Manutenção em PEV', cat: 'coleta' },
  'INSTALACAO DE CONTENEDORES DE LIXO': { nome: 'Instalação de contêineres de lixo', cat: 'coleta' },
  'INSTALACAO DE PAPELEIRAS': { nome: 'Instalação de papeleiras', cat: 'coleta' },
  'AVAL. INST. DE CESTAS DE LIXO': { nome: 'Avaliação para instalação de cestas de lixo', cat: 'coleta' },
  'MUDANCA DE PONTO DE CONFINAMENTO DE LIXO': {
    nome: 'Mudança de ponto de confinamento de lixo',
    cat: 'coleta',
  },
  'RECLAMACAO CONTENEDOR-CACAMBA ESTACIONARIA': {
    nome: 'Reclamação de contêiner ou caçamba estacionária',
    cat: 'coleta',
  },
};

function formatarFallback(texto) {
  const limpo = texto.trim().toLowerCase();
  return limpo ? limpo.charAt(0).toUpperCase() + limpo.slice(1) : 'Serviço de limpeza urbana';
}

function inferirCategoria(servico) {
  if (servico.includes('CANAL') || servico.includes('GALERIA') || servico.includes('VALETA')) return 'canal';
  if (servico.includes('PONTO CRITICO') || servico.includes('DESCARTE IRREGULAR')) return 'critico';
  if (servico.includes('CAPINACAO') || servico.includes('VARRICAO') || servico.includes('PRACA') || servico.includes('ESCADARIA')) return 'capinacao';
  if (servico.includes('COLETA') || servico.includes('PEV') || servico.includes('CONTENEDOR') || servico.includes('CACAMBA') || servico.includes('PAPELEIRA') || servico.includes('CESTA')) return 'coleta';
  return 'entulho';
}

export function classificarServico(descricaoBruta) {
  const chave = descricaoBruta ? descricaoBruta.trim().toUpperCase() : '';
  if (!chave) return { valido: false };

  const passa =
    PALAVRAS_RESIDUO.some((p) => chave.includes(p)) &&
    !EXCLUIR.some((e) => chave.includes(e));

  if (!passa) return { valido: false };

  const mapeado = MAPA_SERVICOS[chave];
  if (mapeado) {
    return { valido: true, categoria: mapeado.cat, nomeFormatado: mapeado.nome };
  }

  return {
    valido: true,
    categoria: inferirCategoria(chave),
    nomeFormatado: formatarFallback(chave),
  };
}

export function nivelPorVolume(volume) {
  if (volume >= 30) return 'cronico';
  if (volume >= 15) return 'alto';
  if (volume >= 5) return 'medio';
  return 'baixo';
}

// Desenha os 5 símbolos vetoriais nítidos (48x48) no motor gráfico do MapLibre
function desenharForma(forma, corPreenchimento, corBorda) {
  const tam = 48;
  const canvas = document.createElement('canvas');
  canvas.width = tam;
  canvas.height = tam;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = corPreenchimento;
  ctx.strokeStyle = corBorda;
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.beginPath();

  if (forma === 'circulo') {
    ctx.arc(24, 24, 17, 0, Math.PI * 2);
  } else if (forma === 'quadrado') {
    ctx.roundRect(8, 8, 32, 32, 6);
  } else if (forma === 'triangulo') {
    ctx.moveTo(24, 6);
    ctx.lineTo(42, 39);
    ctx.lineTo(6, 39);
    ctx.closePath();
  } else if (forma === 'losango') {
    ctx.moveTo(24, 5);
    ctx.lineTo(43, 24);
    ctx.lineTo(24, 43);
    ctx.lineTo(5, 24);
    ctx.closePath();
  } else if (forma === 'gota') {
    ctx.moveTo(24, 5);
    ctx.bezierCurveTo(38, 22, 41, 31, 36, 38);
    ctx.arc(24, 30, 13.5, 0.35, Math.PI - 0.35, false);
    ctx.bezierCurveTo(7, 31, 10, 22, 24, 5);
    ctx.closePath();
  }

  ctx.fill();
  ctx.stroke();

  return ctx.getImageData(0, 0, tam, tam);
}

export function registrarIconesMapa(map, tema) {
  const corBorda = tema === 'escuro' ? '#f8f1d9' : '#1e241f';

  CATEGORIAS.forEach(({ id, forma }) => {
    Object.entries(NIVEIS_COR).forEach(([nivel, cor]) => {
      const nomeIcone = `${id}-${nivel}`;
      if (map.hasImage(nomeIcone)) map.removeImage(nomeIcone);
      map.addImage(nomeIcone, desenharForma(forma, cor, corBorda), { pixelRatio: 2 });
    });
  });
}