import { useEffect, useId, useRef, useState } from 'react';
import { criarConta, entrar } from '../api.js';
import { ultimoPerfil } from '../sessao.js';
import Logo from '../componentes/Logo.jsx';

// Tela de entrada. À esquerda, a marca; à direita, a escolha do perfil e o formulário.
// O perfil é escolhido antes do e-mail porque decide a página que abre depois (Cidadão ou Gestor).
const PERFIS = {
  cidadao: { nome: 'Cidadão', artigo: 'cidadão', descricao: 'Para quem mora no Recife. Linguagem simples, sem termos técnicos.' },
  gestor: { nome: 'Gestor', artigo: 'gestor', descricao: 'Para prefeitura e equipe técnica. Fontes, método e relatório para imprimir.' },
};
const SENHA_MINIMA = 8;
const EMAIL_VALIDO = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

function Campo({ id, rotulo, erro, dica, children }) {
  return <div className={`campo${erro ? ' campo--erro' : ''}`}>
    <label htmlFor={id}>{rotulo}</label>
    {children}
    {dica && !erro && <small id={`${id}-dica`}>{dica}</small>}
    {erro && <small id={`${id}-erro`} className="campo-erro"><span aria-hidden="true">!</span> {erro}</small>}
  </div>;
}

export default function Entrar({ aoEntrar, aviso }) {
  const base = useId();
  const [modo, setModo] = useState('entrar');
  const [perfil, setPerfil] = useState(ultimoPerfil);
  const [campos, setCampos] = useState({ nome: '', email: '', senha: '' });
  const [mostrar, setMostrar] = useState(false);
  const [erros, setErros] = useState({});
  const [erroGeral, setErroGeral] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const refs = { email: useRef(null), senha: useRef(null) };
  const titulo = useRef(null);
  const criando = modo === 'criar';
  const p = PERFIS[perfil];
  const id = nome => `${base}-${nome}`;

  useEffect(() => { document.title = (criando ? 'Criar conta' : 'Entrar') + ' · WasteStack'; }, [criando]);

  const mudar = nome => e => { setCampos(c => ({ ...c, [nome]: e.target.value })); setErros(x => ({ ...x, [nome]: undefined })); };

  function trocarModo() {
    setModo(criando ? 'entrar' : 'criar');
    setErros({}); setErroGeral(null);
    requestAnimationFrame(() => titulo.current?.focus());
  }

  function trocarPerfil(novo) { setPerfil(novo); setErroGeral(null); }

  function validar() {
    const e = {};
    if (!EMAIL_VALIDO.test(campos.email.trim())) e.email = 'Digite um e-mail válido, como nome@exemplo.com.';
    if (!campos.senha) e.senha = 'Digite a senha.';
    else if (criando && campos.senha.length < SENHA_MINIMA) e.senha = `A senha precisa ter pelo menos ${SENHA_MINIMA} caracteres.`;
    return e;
  }

  async function enviar(ev) {
    ev.preventDefault();
    setErroGeral(null);
    const e = validar();
    setErros(e);
    const primeiro = ['email', 'senha'].find(k => e[k]);
    if (primeiro) { refs[primeiro].current?.focus(); return; }
    setEnviando(true);
    try {
      const sessao = criando
        ? await criarConta({ nome: campos.nome, email: campos.email, senha: campos.senha, perfil })
        : await entrar(campos.email, campos.senha, perfil);
      aoEntrar(sessao);
    } catch (err) {
      setEnviando(false);
      if (err.status === undefined || err.status >= 500) {
        setErroGeral({ texto: 'Não foi possível falar com o servidor. Confira se ele está ligado e tente de novo.' });
      } else if (err.detalhe?.perfil_da_conta) {
        setErroGeral({ texto: err.message, trocarPara: err.detalhe.perfil_da_conta });
      } else if (err.status === 409) {
        setErroGeral({ texto: err.message, irPara: 'entrar' });
      } else {
        setErroGeral({ texto: err.message });
      }
    }
  }

  const acao = enviando ? (criando ? 'Criando a conta…' : 'Entrando…') : (criando ? `Criar conta de ${p.artigo}` : `Entrar como ${p.artigo}`);
  const descrito = (nome, dica) => erros[nome] ? id(nome) + '-erro' : (dica ? id(nome) + '-dica' : undefined);

  return <div className="entrada">
    <aside className="entrada-marca" aria-label="WasteStack">
      <p className="rubrica">Recife em Dados</p>
      <div className="entrada-identidade">
        <Logo escuro className="entrada-logo" />
        <div>
          <p className="entrada-nome">WasteStack</p>
          <p className="entrada-lema">Dados abertos sobre a limpeza urbana do Recife, para quem mora na cidade e para quem cuida dela.</p>
        </div>
      </div>
      <p className="entrada-rodape">Duas páginas: <b>Limpeza urbana</b> e <b>Descarte e destino</b>. Fontes: Prefeitura do Recife (dados abertos) e IBGE.</p>
    </aside>

    <main className="entrada-area" id="principal">
      <div className="entrada-cartao">
        <p className="rubrica">{criando ? 'Nova conta' : 'Acesso'}</p>
        <h1 ref={titulo} tabIndex={-1}>{criando ? 'Criar conta de teste' : 'Entrar'}</h1>
        <p className="entrada-sub">{criando
          ? 'Escolha o tipo de conta e cadastre um e-mail e uma senha de teste.'
          : 'Escolha como quer ver os dados e entre com seu e-mail.'}</p>

        {aviso && !erroGeral && <p className="entrada-aviso" role="status">{aviso}</p>}

        <form onSubmit={enviar} noValidate>
          <fieldset className="perfis">
            <legend>{criando ? 'Tipo de conta' : 'Entrar como'}</legend>
            {Object.entries(PERFIS).map(([chave, info]) => <div className="perfil-opcao" key={chave}>
              <input type="radio" name="perfil" id={id('perfil-' + chave)} value={chave}
                checked={perfil === chave} onChange={() => trocarPerfil(chave)} />
              <label htmlFor={id('perfil-' + chave)}>
                <span className="perfil-nome"><i aria-hidden="true" />{info.nome}</span>
                <span className="perfil-desc">{info.descricao}</span>
              </label>
            </div>)}
          </fieldset>

          {criando && <Campo id={id('nome')} rotulo={<>Nome <span className="opcional">(opcional)</span></>} dica="Aparece no topo da página depois de entrar.">
            <input id={id('nome')} type="text" autoComplete="name" maxLength={60} value={campos.nome} onChange={mudar('nome')}
              aria-describedby={id('nome') + '-dica'} />
          </Campo>}

          <Campo id={id('email')} rotulo="E-mail" erro={erros.email}>
            <input id={id('email')} ref={refs.email} type="email" autoComplete="email" inputMode="email" maxLength={120}
              value={campos.email} onChange={mudar('email')} aria-invalid={Boolean(erros.email)} aria-describedby={descrito('email')} />
          </Campo>

          <Campo id={id('senha')} rotulo="Senha" erro={erros.senha}
            dica={criando ? `Pelo menos ${SENHA_MINIMA} caracteres. Use uma senha só para teste.` : null}>
            <div className="senha">
              <input id={id('senha')} ref={refs.senha} type={mostrar ? 'text' : 'password'} maxLength={128}
                autoComplete={criando ? 'new-password' : 'current-password'} value={campos.senha} onChange={mudar('senha')}
                aria-invalid={Boolean(erros.senha)} aria-describedby={descrito('senha', criando)} />
              <button type="button" className="senha-mostrar" aria-pressed={mostrar} aria-controls={id('senha')}
                onClick={() => setMostrar(m => !m)}>{mostrar ? 'Ocultar' : 'Mostrar'}</button>
            </div>
          </Campo>

          {erroGeral && <div className="entrada-erro" role="alert">
            <p>{erroGeral.texto}</p>
            {erroGeral.trocarPara && <button type="button" onClick={() => trocarPerfil(erroGeral.trocarPara)}>
              Escolher {PERFIS[erroGeral.trocarPara].nome}</button>}
            {erroGeral.irPara && <button type="button" onClick={trocarModo}>Ir para Entrar</button>}
          </div>}

          <button type="submit" className="entrada-principal" disabled={enviando} aria-busy={enviando}>{acao}</button>
        </form>

        <p className="entrada-troca">{criando ? 'Já tem conta?' : 'Ainda não tem conta?'}{' '}
          <button type="button" onClick={trocarModo}>{criando ? 'Entrar' : 'Criar conta de teste'}</button></p>

        <p className="entrada-nota">Demonstração local: as contas ficam só neste computador, e a senha nunca é guardada como texto (só o hash).</p>
      </div>
    </main>
  </div>;
}
