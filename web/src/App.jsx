import { useEffect, useMemo, useState } from 'react';
import { carregarDados } from './api.js';
import { derivar } from './derivar.js';
import { Perfil } from './componentes/base.jsx';
import Topo, { Indice } from './componentes/Topo.jsx';
import Pulso from './blocos/Pulso.jsx';
import Orcamento from './blocos/Orcamento.jsx';
import Atendimento from './blocos/Atendimento.jsx';
import Recorrencia from './blocos/Recorrencia.jsx';
import Territorio from './blocos/Territorio.jsx';
import Relevo from './blocos/Relevo.jsx';
import Equidade from './blocos/Equidade.jsx';
import Descarte from './blocos/Descarte.jsx';
import Cuidado from './blocos/Cuidado.jsx';
import Apendice from './blocos/Apendice.jsx';

const SECOES = [
  ['pulso', 'Pulso da cidade'], ['orcamento', 'Orçamento e custo'], ['atendimento', 'Atendimento'],
  ['recorrencia', 'Recorrência'], ['territorio', 'Território e RPAs'], ['relevo', 'Morro, rio e encosta'],
  ['equidade', 'Carência × reclamação'], ['descarte', 'Descarte e redes'], ['cuidado', 'Leia com cuidado'],
  ['apendice', 'Apêndice'],
];

// Rola até o bloco, descontando o topo fixo.
const irPara = (id) => (evento) => {
  evento?.preventDefault?.();
  const el = document.getElementById(id);
  if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 96, behavior: 'smooth' });
};

// Bloco que está no alto da tela, para marcar o índice.
function useSecaoAtiva(pronto) {
  const [ativa, setAtiva] = useState(SECOES[0][0]);
  useEffect(() => {
    if (!pronto) return undefined;
    const atualizar = () => {
      let atual = SECOES[0][0];
      for (const [id] of SECOES) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top < 200) atual = id;
      }
      setAtiva(atual);
    };
    window.addEventListener('scroll', atualizar, { passive: true });
    atualizar();
    return () => window.removeEventListener('scroll', atualizar);
  }, [pronto]);
  return ativa;
}

export default function App() {
  const [perfil, setPerfil] = useState('gestor');
  const [dados, setDados] = useState(null);
  const [erro, setErro] = useState(null);

  useEffect(() => {
    let vivo = true;
    carregarDados(perfil)
      .then((d) => { if (vivo) { setDados(d); setErro(null); } })
      .catch((e) => { if (vivo) setErro(e.message); });
    return () => { vivo = false; };
  }, [perfil]);

  const x = useMemo(() => (dados ? derivar(dados) : null), [dados]);
  const ativa = useSecaoAtiva(Boolean(x));
  const contexto = useMemo(() => ({ ehGestor: perfil === 'gestor', figuras: dados?.figuras ?? {} }), [perfil, dados]);

  if (!x) {
    return (
      <div className="aviso-carga" role="status">
        <h1>{erro ? 'Não foi possível carregar os dados' : 'Carregando os dados públicos…'}</h1>
        {erro && (
          <>
            <p>{erro}</p>
            <p>Confira se o servidor está rodando (<code>python -m app.servidor</code> ou <code>docker compose up</code>)
              e se o pipeline já gerou o resumo (notebook 28, <code>data/gold/dados_publicos_resumo.json</code>).</p>
          </>
        )}
      </div>
    );
  }

  return (
    <Perfil.Provider value={contexto}>
      <div className="pagina">
        <Topo perfil={perfil} aoTrocarPerfil={setPerfil} geradoEm={dados.gerado_em} secoes={SECOES} ativa={ativa} irPara={irPara} />
        <div className="corpo">
          <Indice secoes={SECOES} ativa={ativa} irPara={irPara} />
          <main className="conteudo">
            <Pulso x={x} irPara={irPara} />
            <Orcamento x={x} irPara={irPara} />
            <Atendimento x={x} />
            <Recorrencia x={x} />
            <Territorio x={x} mapa={dados.mapa} />
            <Relevo x={x} />
            <Equidade x={x} />
            <Descarte x={x} />
            <Cuidado x={x} />
            <Apendice x={x} pipeline={dados.pipeline} />
          </main>
        </div>
      </div>
    </Perfil.Provider>
  );
}
