import { conteudoApendice } from '../conteudo/apendice.js';
import { br } from '../formato.js';

const Itens = ({ lista, claro = false }) => lista.map((x) => (
  <div key={x.t} className="apendice-item"><strong className={claro ? 'claro' : undefined}>{x.t}</strong><span>{x.d}</span></div>
));

// 10 · Apêndice para a equipe: auditoria, design system "Caderno cívico", um gráfico por natureza de dado, Gestalt e IHC.
export default function Apendice({ x, pipeline }) {
  const a = conteudoApendice(x, pipeline);
  const c = x.t.central156;

  return (
    <section id="apendice" className="apendice">
      <div className="apendice-cab">
        <span className="apendice-num">10 — Apêndice para a equipe</span>
        <h2>Auditoria, design system e justificativa</h2>
        <p>
          Todo número desta página chega pela API do projeto (<span className="mono">/api/dados-publicos</span>), que entrega o
          {' '}dados_publicos_resumo.json do notebook 28, montado a partir das saídas gravadas dos notebooks 15 e 20 a 26.
          Nenhum valor está escrito no front, e nenhum foi estimado.
        </p>
      </div>

      <div className="apendice-parte">
        <span className="apendice-sub">A · Auditoria e arquitetura da informação</span>
        <div className="apendice-grade">
          <div className="apendice-cartao">
            <span className="apendice-cartao-titulo">O que a auditoria encontrou</span>
            <Itens lista={a.achados} claro />
          </div>
          <div className="apendice-cartao">
            <span className="apendice-cartao-titulo">O que ficou de fora, e por quê</span>
            <Itens lista={a.fora} claro />
          </div>
        </div>
        <div className="hierarquia">
          {a.hierarquia.map((h) => (
            <div key={h.k}><span className="mono">{h.k}</span><span className="serif">{h.t}</span><span>{h.d}</span></div>
          ))}
        </div>
      </div>

      <div className="apendice-parte">
        <span className="apendice-sub">B · Design system “Caderno Cívico”</span>
        <p className="apendice-texto">
          A referência é um relatório técnico impresso: papel quente, tinta escura, linhas finas e figuras numeradas. As cores vêm da
          paisagem do Recife, o mangue e o barro. Fica longe dos painéis SaaS genéricos e dos templates arredondados.
        </p>
        <div className="amostras">
          {a.swatches.map((s) => (
            <div key={s.hex}>
              <i style={{ background: s.hex }} />
              <span><b>{s.nome}</b><span className="mono suave">{s.hex}</span><span className="apoio">{s.papel}</span></span>
            </div>
          ))}
        </div>
        <div className="apendice-grade">
          <div className="cartao-papel">
            <span className="fig-rotulo">Tipografia</span>
            <div className="tipo-linha"><span className="serif tipo-display">{br(c.mediana_dias.drenagem)} <em>dias</em></span>
              <span className="mono suave">Newsreader 500 · display 42–82 / KPI 46 · tracking −2,5%</span></div>
            <div className="tipo-linha"><span className="serif tipo-titulo">Título de figura que afirma</span>
              <span className="mono suave">Newsreader 500 · H2 30–46 · H3 21–25</span></div>
            <div className="tipo-linha"><span style={{ fontSize: 16 }}>Texto corrido e rótulos de interface, legíveis em tamanho pequeno.</span>
              <span className="mono suave">Public Sans 400–700 · 13–19 · altura 1,5</span></div>
            <div className="tipo-linha"><span className="mono" style={{ fontSize: 14 }}>{br(c.por_categoria.lixo)} · {br(c.mediana_dias.lixo)} d · FIG. 02.1</span>
              <span className="mono suave">IBM Plex Mono 400–500 · valores e rótulos · 11–14</span></div>
          </div>
          <div className="cartao-papel cartao-papel--espaco">
            <span className="fig-rotulo">Espaço, forma e componentes</span>
            <div className="espacos">
              {a.espacos.map((v) => <div key={v}><i style={{ width: Math.min(v, 48), height: Math.min(v, 48) }} /><span className="mono suave">{v}</span></div>)}
            </div>
            <span className="apoio" style={{ fontSize: 13 }}>Grade de 8 px. 120 px entre blocos, 28 px entre o cabeçalho e as figuras, 20 px entre figuras.</span>
            <div className="componentes">
              {a.componentes.map((x2) => <div key={x2.t}><strong>{x2.t}</strong><span className="apoio">{x2.d}</span></div>)}
            </div>
          </div>
        </div>
      </div>

      <div className="apendice-parte">
        <span className="apendice-sub">C · Um gráfico por natureza de dado</span>
        <div className="tabela-graficos rolagem">
          <table>
            <thead><tr><th>Fig.</th><th>Natureza do dado</th><th>Visual</th><th>Por quê</th></tr></thead>
            <tbody>
              {a.graficos.map((g) => (
                <tr key={g.f}>
                  <td><span className="mono fig-num">{g.f}</span><br /><br /><strong>{g.m}</strong></td>
                  <td className="apoio">{g.n}</td><td>{g.v}</td><td className="apoio">{g.p}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <span className="apendice-nota">
          Base: o ranking de precisão perceptiva de Cleveland &amp; McGill (posição numa escala comum &gt; comprimento &gt; ângulo e área &gt; cor).
          Os donuts da versão atual viraram barras e waffle.
        </span>
      </div>

      <div className="apendice-grade">
        <div className="apendice-cartao">
          <span className="apendice-sub">D · Gestalt aplicada</span>
          <Itens lista={a.gestalt} />
        </div>
        <div className="apendice-cartao">
          <span className="apendice-sub">E · Carga cognitiva e IHC</span>
          <Itens lista={a.ihc} />
        </div>
      </div>
    </section>
  );
}
