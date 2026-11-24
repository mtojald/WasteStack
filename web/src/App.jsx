import { useEffect, useMemo, useState } from 'react';
import { carregarDados, quemSou, sair } from './api.js';
import { apagarSessao, guardarSessao, lerSessao } from './sessao.js';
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
import Destino, { secoesDestino } from './blocos/Destino.jsx';
import Entrar from './paginas/Entrar.jsx';

const secoes = [['orcamento','Orçamento'], ['atendimento','Atendimento'], ['recorrencia','Recorrência'],
  ['territorio','Território'], ['relevo','Morro e rio'], ['equidade','Equidade'], ['descarte','Redes de descarte'],
  ['cuidado','Como ler'], ['apendice','Fontes']];
const ehDestino = caminho => ['/destino', '/destino/', '/recife/destino.html'].includes(caminho);
const VOLTAS = ['/', '/destino'];  // para onde a tela de entrada pode mandar depois do login
const irPara = id => () => { window.location.hash = id; };

function Pagina({ sessao, destino, aoSair, aoExpirar }) {
  const perfil = sessao.usuario.perfil;
  const [dados, setDados] = useState(null);
  const [erro, setErro] = useState('');
  const [tentativa, tentar] = useState(0);
  useEffect(() => {
    const controle = new AbortController();
    let consultando = false;
    const atualizar = async () => {
      if (consultando || document.hidden) return;
      consultando = true;
      try {
        const proximo = await carregarDados(perfil, destino, sessao.token, controle.signal);
        if (!controle.signal.aborted) { setDados(proximo); setErro(''); }
      } catch (e) {
        if (controle.signal.aborted) return;
        if (e.status === 401 || e.status === 403) aoExpirar();
        else setErro(e.message);
      } finally { consultando = false; }
    };
    atualizar();
    document.addEventListener('visibilitychange', atualizar);
    const timer = window.setInterval(atualizar, 60000);
    return () => { controle.abort(); clearInterval(timer); document.removeEventListener('visibilitychange', atualizar); };
  }, [perfil, destino, tentativa]);
  const pronto = Boolean(dados);
  useEffect(() => {
    document.title = (destino ? 'Descarte e destino' : 'Limpeza urbana') + ' · Recife em Dados';
    if (pronto && location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }, [pronto, destino]);
  const x = useMemo(() => dados && !destino ? derivar(dados) : null, [dados, destino]);
  return <Perfil.Provider value={{ ehGestor: perfil === 'gestor', figuras: dados?.figuras ?? {} }}>
    <Topo usuario={sessao.usuario} aoSair={aoSair} destino={destino} gerado={dados?.gerado_em} />
    <main className="caderno" id="principal">
      {erro && <div className="aviso" role="alert">{dados ? 'Falha ao atualizar. Exibindo a última consulta.' : 'Não foi possível carregar os dados.'} {erro} <button onClick={() => tentar(t => t + 1)}>Tentar novamente</button></div>}
      {!pronto && !erro && <p role="status">Consultando os dados públicos…</p>}
      {pronto && (destino ? <Destino dados={dados} indice={<Indice secoes={secoesDestino}/>} /> : <>
        <div id="pulso"><Pulso x={x}/></div><Indice secoes={secoes}/>
        <div className="conteudo"><Orcamento x={x} irPara={irPara}/><Atendimento x={x}/><Recorrencia x={x}/>
          <Territorio x={x} mapa={dados.mapa}/><Relevo x={x}/><Equidade x={x}/><Descarte x={x}/>
          <Cuidado x={x}/><Apendice x={x} pipeline={dados.pipeline}/></div></>)}
    </main>
  </Perfil.Provider>;
}

export default function App() {
  const [caminho, setCaminho] = useState(() => window.location.pathname);
  const [sessao, setSessao] = useState(lerSessao);
  const [conferida, setConferida] = useState(() => !lerSessao());
  const [aviso, setAviso] = useState('');
  const naEntrada = caminho === '/entrar' || caminho === '/entrar/';

  function ir(para) {
    window.history.replaceState(null, '', para);
    setCaminho(para.split(/[?#]/)[0]);
  }

  // Confere no servidor se a sessão guardada ainda vale (o servidor pode ter sido reiniciado com outro banco).
  useEffect(() => {
    if (conferida) return;
    quemSou(sessao.token)
      .then(u => setSessao(s => ({ ...s, usuario: { id: u.id, apelido: u.apelido, perfil: u.perfil } })))
      .catch(e => { if (e.status === 401) { apagarSessao(); setSessao(null); } })
      .finally(() => setConferida(true));
  }, []);

  // Sem sessão: vai para /entrar e guarda a página pedida. Com sessão: sai de /entrar para a página certa.
  useEffect(() => {
    if (!conferida) return;
    if (!sessao && !naEntrada) {
      const volta = VOLTAS.includes(caminho) && caminho !== '/' ? `?volta=${encodeURIComponent(caminho)}` : '';
      ir('/entrar' + volta);
    } else if (sessao && naEntrada) {
      const volta = new URLSearchParams(window.location.search).get('volta');
      ir(VOLTAS.includes(volta) ? volta : '/');
    }
  }, [conferida, sessao, naEntrada]);

  function aoEntrar(nova) {
    guardarSessao(nova);
    setAviso('');
    setSessao(nova);
  }

  function encerrar(mensagem) {
    if (sessao) sair(sessao.token).catch(() => { /* a sessão some do navegador mesmo sem resposta */ });
    apagarSessao();
    setAviso(mensagem);
    setSessao(null);
  }

  if (!conferida) return <p className="carregando-acesso" role="status">Conferindo o acesso…</p>;
  if (!sessao || naEntrada) return <Entrar aoEntrar={aoEntrar} aviso={aviso} />;
  return <Pagina key={sessao.usuario.perfil + caminho} sessao={sessao} destino={ehDestino(caminho)}
    aoSair={() => encerrar('Você saiu. Até a próxima.')}
    aoExpirar={() => encerrar('Sua sessão terminou. Entre de novo para continuar.')} />;
}
