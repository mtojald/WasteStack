export default function Abertura({ tema, titulo, descricao, acoes, nota, destaque, valor, legenda, periodo }) {
  return <section className="abertura"><div><p className="rubrica">Recife em Dados / {tema}</p>
    <h1>{titulo}</h1><p className="lead">{descricao}</p>
    <div className="acoes">{acoes.map(([url, texto]) => <a href={url} key={url}>{texto}</a>)}</div>
    {nota && <small>{nota}</small>}</div>
    <aside><p className="rubrica">{destaque}</p><strong>{valor}</strong><p>{legenda}</p><small>{periodo}</small></aside>
  </section>;
}
