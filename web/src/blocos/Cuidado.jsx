import { CabecalhoBloco, Empilhada, Figura, Legenda, usePerfil } from '../componentes/base.jsx';
import { br, maiuscula, milhoes, pct } from '../formato.js';
import { MANGUE_300, MANGUE_700, REFERENCIA } from '../cores.js';

const LISTRAS = 'repeating-linear-gradient(45deg,#DCD4C6 0 4px,#B3AA9C 4px 8px)';
// Rótulos curtos dos motivos que vêm do notebook 21.
const MOTIVO_CURTO = {
  'rua existe, mas não neste bairro (relação oficial)': 'rua existe, mas não neste bairro',
  'bairro não informado ou não reconhecido': 'bairro não informado',
};
// Temas do resumo, na ordem e com o nome da tabela de fontes.
const TEMAS = [['territorio', 'Território'], ['central156', 'Central 156'], ['agua', 'Água'], ['morros', 'Morros'],
  ['coleta', 'Coleta e redes'], ['descarte', 'Descarte'], ['orcamento', 'Orçamento'], ['feiras', 'Feiras e mercados'], ['cobertura', 'Cobertura']];

// 09 · Leia com cuidado: como o 156 foi localizado, as ressalvas e de onde vem cada tema.
export default function Cuidado({ x }) {
  const { ehGestor } = usePerfil();
  const { t } = x;
  const c = t.central156;
  const loc = c.localizacao;
  const met = loc.por_metodo_pct;
  const m = t.morros;
  const cb = t.cobertura;
  const d = t.descarte;
  const terr = t.territorio;
  const ressalvas = [
    { t: 'Chamado não é tonelada', d: 'O 156 mede quem pediu, não quanto lixo há. Bairro que reclama pouco não está necessariamente limpo.' },
    { t: 'Não é mapa de alagamento', d: `A Defesa Civil registrou alagamento só ${br(m.alagamento_registros)} vezes, em ${br(m.alagamento_dias)} dias (${pct((100 * m.alagamento_registros) / m.acoes)} das ações).` },
    { t: 'Score não é previsão', d: `Nos ${br(cb.teste.acaso)}% de maior score, ele capta ${pct(cb.teste.score)} dos chamados de ${c.teste.fim.slice(0, 4)}; o histórico simples capta ${pct(cb.teste.historico)}.` },
    { t: 'Zonas de silêncio são hipótese', d: `As ${br(cb.zonas)} áreas mostram onde se reclama pouco apesar da carência; não provam que há lixo.` },
    { t: 'Orçamento previsto', d: `R$ ${milhoes(t.orcamento.limpeza_valor)} mi é a dotação da LOA ${t.orcamento.ano}, não o gasto realizado.` },
    { t: 'Locais sem verificação', d: `Nenhuma das três listas tem data; ${br(d.ecoestacoes_sem_coordenada)} das ${br(d.ecoestacoes)} ecoestações não têm coordenada.` },
    { t: '156 sem a coluna NUMERO', d: 'Deduplicação por serviço + rua + bairro + data. Sem NUMERO, não dá para comprovar endereços distintos.' },
    { t: 'Cadastro com ruídos', d: `${br(terr.rios_rua)} “ruas” do cadastro são rios; IBGE e prefeitura coincidem em ${pct(terr.pct_sobreposicao)} da área.` },
  ];

  return (
    <section id="cuidado" className="bloco">
      <CabecalhoBloco num="09" rotulo="Leia com cuidado" titulo="Até onde posso confiar nestes números?" ocre>
        Registro e chamado não são toneladas de lixo. Cada tema traz fonte, período e ressalvas.
      </CabecalhoBloco>
      <div className="linha">
        <Figura id="09.1" solto rotulo="Como o 156 foi localizado" tamanho={21} estilo={{ flex: '1 1 360px' }}
          titulo={`${pct(c.pct_mapeados)} do recorte tem lugar, a maioria ${met.rua_bairro > met.coordenada ? 'pela rua e não pelo ponto' : 'pelo ponto e não pela rua'}`}
          nota={`Pela rua, a precisão mediana é de ~${br(loc.precisao_rua_m)} m: o pedido é repartido ao longo da rua e não marca o ponto do chamado.`}>
          <Empilhada partes={[{ pct: met.coordenada, cor: MANGUE_700 }, { pct: met.rua_bairro, cor: MANGUE_300 }, { pct: met.sem_lugar, padrao: LISTRAS }]} />
          <Legenda itens={[{ rotulo: `Coordenada ${pct(met.coordenada)}`, cor: MANGUE_700 }, { rotulo: `Rua + bairro ${pct(met.rua_bairro)}`, cor: MANGUE_300 },
            { rotulo: `Sem lugar ${pct(met.sem_lugar)}`, cor: REFERENCIA }]} />
          <div className="motivos">
            <span className="fig-rotulo">Por que ficou sem lugar</span>
            {loc.motivos_sem_lugar.map((x2) => (
              <div key={x2.motivo}><span>{maiuscula(MOTIVO_CURTO[x2.motivo] || x2.motivo)}</span><span className="mono">{br(x2.chamados)}</span></div>
            ))}
          </div>
        </Figura>

        <div className="ressalvas">
          <span className="ressalvas-titulo">Ressalvas que mudam a leitura</span>
          <div>
            {ressalvas.map((r) => <div key={r.t}><strong>{r.t}</strong><span>{r.d}</span></div>)}
          </div>
        </div>
      </div>

      <div className="tabela-fontes rolagem">
        <table>
          <thead>
            <tr><th>Tema</th><th>Fonte</th><th>Período</th>{ehGestor && <th>Notebooks</th>}</tr>
          </thead>
          <tbody>
            {TEMAS.filter(([k]) => t[k]).map(([k, nome]) => (
              <tr key={k}>
                <td>{nome}</td><td>{t[k].fonte}</td><td>{t[k].periodo}</td>
                {ehGestor && <td>{(t[k].fonte_tecnica || '').replace(/^notebooks? /, '').replace(/ e /g, ', ')}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
