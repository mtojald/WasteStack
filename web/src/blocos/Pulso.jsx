import Abertura from '../componentes/Abertura.jsx';
import { br, milhoes, pct, dataCurta } from '../formato.js';

export default function Pulso({ x }) {
  const { central156: c, orcamento: o } = x.t;
  return <>
    <Abertura tema="Limpeza urbana" titulo={<><em>R$ {milhoes(o.limpeza_valor)} milhões</em> previstos para a limpeza do Recife.</>}
      descricao="Da coleta de lixo à drenagem, acompanhe o orçamento da cidade, o atendimento dos pedidos e a cobertura dos serviços."
      acoes={[[ '#atendimento', 'Comparar os serviços ↓'], ['/destino#buscar', 'Onde descartar →']]}
      nota={`Orçamento previsto na LOA de ${o.ano}. O gasto efetivo depende dos dados de execução.`}
      destaque="Atendimento de drenagem" valor={`${br(c.mediana_dias.drenagem)} dias`}
      legenda="de mediana para atender um pedido de drenagem na Central 156." periodo={c.periodo} />
    <div className="faixa">
      <div><b>{br(c.recorte)}</b><span>chamados de lixo, vias e drenagem</span><small>{c.periodo}</small></div>
      <div><b>{br(x.filaTotal)}</b><span>pedidos de drenagem na fila</span><small>Posição em {dataCurta(c.fila_drenagem.data)}</small></div>
      <div><b>{pct(c.pct_recorrencia)}</b><span>dos chamados em ruas reincidentes</span><small>{c.teste.rotulo}</small></div>
    </div>
  </>;
}
