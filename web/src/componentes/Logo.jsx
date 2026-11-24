import desenho from './logo-wastestack.svg?raw';

// Logo do WasteStack (pilha de dados com o W, cercada pelas setas do ciclo), redesenhada em vetor.
// As cores vêm do CSS (.logo-pilha e .logo-setas): mangue e barro no papel; papel e barro claro no fundo escuro.
export default function Logo({ escuro = false, rotulo, className = '' }) {
  return <span className={`logo${escuro ? ' logo--escuro' : ''} ${className}`.trim()}
    role={rotulo ? 'img' : undefined} aria-label={rotulo} aria-hidden={rotulo ? undefined : true}
    dangerouslySetInnerHTML={{ __html: desenho }} />;
}
