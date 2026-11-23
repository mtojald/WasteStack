import { useState } from 'react';
import { CabecalhoBloco, Figura } from '../componentes/base.jsx';
import { br, milhoes, pct } from '../formato.js';
import { BARRO_700, BARRO_900 } from '../cores.js';

// 02 · Orçamento e custo: valor previsto na LOA, simulação de eficiência, escala por morador e sinais de retrabalho.
export default function Orcamento({ x, irPara }) {
  const [eficiencia, setEficiencia] = useState(1);
  const { t } = x;
  const orc = t.orcamento;
  const c = t.central156;
  const valorMi = milhoes(orc.limpeza_valor);
  const porMorador = br(orc.por_morador);

  const sinais = [
    { n: br(c.fila_drenagem.parados), t: `pedidos de drenagem parados desde ${x.anosParados}`, link: '→ 03', cor: BARRO_900, ir: 'atendimento' },
    { n: pct(c.pct_recorrencia), t: `dos chamados de ${c.teste.rotulo} em ruas que já tinham chamado`, link: '→ 04', cor: BARRO_700, ir: 'recorrencia' },
    { n: pct(t.territorio.plano['Sem galeria registrada']), t: 'das faces de quadra sem galeria registrada', link: '→ 05', cor: BARRO_700, ir: 'territorio' },
    { n: pct(t.coleta.pct_sem_seletiva), t: 'dos hexágonos com vias sem coleta seletiva cadastrada', link: '→ 05', cor: BARRO_700, ir: 'territorio' },
  ];

  return (
    <section id="orcamento" className="bloco">
      <CabecalhoBloco num="02" rotulo="Orçamento e custo" titulo="Quanto custa limpar a cidade, e onde a eficiência pode render?">
        A LOA prevê R$ {valorMi} mi para a limpeza em {orc.ano}. Os chamados do 156 mostram onde o atendimento demora e os pedidos se repetem.
      </CabecalhoBloco>
      <div className="linha">
        <Figura id="02.1" rotulo={`Orçamento ${orc.ano} · limpeza urbana`} areia estilo={{ flex: '1.2 1 380px' }}>
          <span className="orc-valor">R$ {valorMi} mi</span>
          <span className="selo-ocre">previsto na LOA, não gasto realizado</span>
          <div className="simulador">
            <label htmlFor="eficiencia">Se a operação ganhar <strong>{eficiencia}%</strong> de eficiência</label>
            <input id="eficiencia" type="range" min="1" max="15" step="1" value={eficiencia}
              onChange={(e) => setEficiencia(Number(e.target.value))} />
            <div className="simulador-resultado">
              <span>ordem de grandeza</span><b>R$ {milhoes(x.economia(eficiencia))} mi</b>
            </div>
            <span className="nota">Cada 1% ≈ R$ {milhoes(x.economia(1))} mi. É uma conta de ordem de grandeza, não economia comprovada.</span>
          </div>
        </Figura>

        <div className="coluna" style={{ flex: '1 1 360px' }}>
          <Figura id="02.2" rotulo="Em escala de morador" titulo={`≈ R$ ${porMorador} por morador no ano`} tamanho={21} compacta
            nota="Conta direta entre dois números públicos, só para dar escala. Não é custo por serviço prestado.">
            <div className="conta">
              <span>Orçamento previsto {orc.ano}</span><span className="mono">R$ {br(orc.limpeza_valor)}</span>
              <span>Moradores (Censo 2022)</span><span className="mono">÷ {br(t.territorio.populacao)}</span>
              <span className="conta-total">Por morador</span><span className="mono conta-total">≈ R$ {porMorador}</span>
            </div>
          </Figura>
          <Figura id="02.3" rotulo="Onde olhar primeiro" titulo="Os sinais de espera e retrabalho já estão nos dados" tamanho={21} compacta
            nota="Esses indicadores apontam onde investigar atrasos e lacunas.">
            <div className="sinais">
              {sinais.map((s) => (
                <button key={s.t} type="button" onClick={irPara(s.ir)}>
                  <b style={{ color: s.cor }}>{s.n}</b><span>{s.t}</span><span className="mono suave">{s.link}</span>
                </button>
              ))}
            </div>
          </Figura>
        </div>
      </div>
    </section>
  );
}
