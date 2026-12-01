# WasteStack — dados públicos de resíduos do Recife

Projeto da startup WasteStack (Grupo 9).

**MVP atual: "Recife em Dados"**, um relatório de uma página, em 10 blocos, sobre o que os dados públicos dizem da limpeza da cidade. A pessoa entra pela tela **/entrar**, escolhendo **Cidadão** ou **Gestor**, e cai na página do seu perfil (não há troca de perfil dentro da página): o gestor vê as fontes técnicas de cada figura e o botão **Exportar relatório** (abre a impressão do navegador, para salvar em PDF).

Desde 23/11/2026 a página é um **front próprio** (pasta `web/`, React + Vite) que monta tudo com os dados da **API em FastAPI** (`/api/dados-publicos`):

```
notebooks (Bronze → Silver → Gold) → data/gold/dados_publicos_resumo.json (notebook 28) → FastAPI → front (web/)
```

Nenhum número está escrito no front: rodar o pipeline de novo muda a página, sem reiniciar o servidor. O visual segue o protótipo da equipe no Claude Design (sistema "Caderno cívico"), que continua em `/recife/` como referência, junto com as versões anteriores `/recife/v2.html` (painel com login de demonstração, 12/11) e `/recife/v1.html` (abas).

Os dados abertos do Recife (Central 156, Área urbana, Faixas Marginais, CIS, Defesa Civil, coleta, descarte, feiras, LOA) e o Censo 2022 são a base. Registros e chamados não são toneladas de lixo; cada achado traz fonte, período e ressalvas.

> **Versão local de demonstração.** Nada está publicado. O login do protótipo é de demonstração: valida o formato do e-mail e da senha na própria página, não é controle de acesso.

## Como rodar o projeto

Se você ainda não tem a pasta do projeto, clone o repositório da equipe. Execute os passos seguintes na pasta que contém o `docker-compose.yml`.

```powershell
git clone https://github.com/mtojald/WasteStack.git
cd WasteStack
```

### Dados necessários na primeira vez

O servidor precisa dos arquivos Parquet da pasta `data/gold/` e do resumo `data/gold/dados_publicos_resumo.json` para a página e a API. O resumo de 23/11/2026 em diante traz também os recortes e os contornos do mapa que o front usa; uma cópia antiga dele precisa ser refeita com `pipeline/executar.py 28`. Desde 24/11/2026 a pasta `data/gold/` vai para o Git: quem clona o repositório já recebe os dados para rodar a aplicação. A Gold só tem tabelas derivadas, sem dado pessoal (sem nome, CPF, telefone, e-mail ou número de casa); as ações da Defesa Civil aparecem só agregadas (bairro × mês, cidade × dia ou hexágono no período inteiro, nunca rua × dia). Silver e os insumos restritos continuam fora do Git. Quem rodar o pipeline faz commit da Gold atualizada junto com o código.

Se você for gerar a Gold a partir das fontes, siga o [passo do pipeline](#pipeline-de-dados) antes de iniciar o servidor. A execução completa também precisa dos insumos restritos do catálogo, que ficam fora do Git.

### Opção 1 — Docker Desktop

Com o Docker Desktop aberto, execute:

```powershell
docker compose up -d --build app
docker compose ps
```

Abra o [Recife em Dados](http://127.0.0.1:8156/) quando o serviço `app` estiver pronto. Se o container estiver reiniciando ou a página demorar a abrir, veja a saída de `docker compose logs --tail 50 app`. Uma mensagem de arquivo Parquet ausente indica que a pasta `data/gold/` está incompleta: atualize o repositório (`git pull`).

O Docker monta o front (pasta `web/`) sozinho, num primeiro estágio com Node, e usa as pastas `data/` e `config/` da pasta do projeto. O app fica em `127.0.0.1:8156`. Para parar, use `docker compose down`. Os arquivos locais em `data/` continuam no computador.

Depois de um `git pull` que altere o código, rode de novo `docker compose up -d --build app`. Se o download das dependências falhar por tempo limite, tente a montagem novamente. Se você já tiver a imagem `wastestack:local` correspondente ao código atual, pode iniciar com `docker compose up -d --no-build --pull never app`.

### Opção 2 — Python no Windows (PowerShell)

Com Python 3.12 instalado, crie o ambiente virtual e instale as dependências na primeira vez:

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements-app.txt
```

Depois de preparar os dados Gold, inicie o servidor:

```powershell
.\.venv\Scripts\python.exe -m app.servidor
```

Espere aparecer o endereço e abra o [Recife em Dados](http://127.0.0.1:8156/). Se o Docker estiver usando a mesma porta, pare-o antes de iniciar o servidor pelo Python.

O front precisa estar montado (pasta `web/dist/`, fora do Git). Sem ele, a raiz abre o protótipo do Claude Design e o servidor avisa no terminal. Para montar, com o [Node.js 22 LTS](https://nodejs.org) instalado:

```powershell
cd web
npm ci
npm run build
cd ..
```

### Mexendo no front

Com o servidor rodando (Opção 2), rode `npm run dev` dentro de `web/` e abra http://127.0.0.1:5173. O Vite recarrega a página a cada mudança no código e repassa as chamadas `/api` para o FastAPI. Cada bloco da página é um arquivo em `web/src/blocos/`; os dados chegam por `web/src/api.js`; contas que mais de um bloco usa ficam em `web/src/derivar.js`. Número novo na tela começa no pipeline (`src/wastestack/dados_publicos.py`, notebook 28), nunca no front.

## Sequência curta para revisar

Para uma revisão hospedada, rode a imagem do `Dockerfile` em uma instância com HTTPS e um volume gravável em `/app/data/operacional` (UID 1000) para preservar contas e sessões. A imagem inclui as tabelas Gold. A instância serve o app completo pela porta interna 8156.

No Render Free, use um banco **libSQL** do Turso para conservar os dados quando o serviço reiniciar. Configure `TURSO_DATABASE_URL` e `TURSO_AUTH_TOKEN` no ambiente do serviço Docker. A verificação de saúde usa `/api/saude`.

Na Vercel, use `web` como **Root Directory**. O projeto de revisão encaminha `/api/*` para o serviço `wastestack-revisao` no Render. Para usar outra instância, defina `WASTESTACK_API_ORIGIN` com a origem HTTPS e publique novamente. Confira se `/entrar` abre diretamente e se `/api/saude` responde com JSON antes de distribuir o link.

1. Abra http://127.0.0.1:8156/entrar e crie uma conta de teste em **Criar conta de teste** (qualquer e-mail e uma senha de 8+ caracteres), marcando **Cidadão** ou **Gestor**. As contas ficam só no banco local (`data/operacional/`, fora do Git) e a senha é guardada como hash PBKDF2. Sem login, as páginas mandam para `/entrar`; o botão **Sair** fica no topo. Os dados vêm de http://127.0.0.1:8156/api/dados-publicos (a documentação da API fica em `/api/docs`).
2. Percorra os 10 blocos pelo índice da esquerda: pulso da cidade, orçamento e custo, atendimento, recorrência, território e RPAs, morro/rio/encosta, carência × reclamação, descarte e redes, **Leia com cuidado** e o apêndice da equipe.
3. O gestor vê **Exportar relatório** e a fonte de cada figura ("Fonte · notebooks …").
4. Clique em **Sair** e entre com uma conta de **Cidadão**: a mesma página, sem exportação e sem as fontes técnicas. A visão de gestor da API (`?perfil=gestor`) só responde com sessão de gestor.
5. Protótipos do design (histórico, números fixos no HTML): http://127.0.0.1:8156/recife/ (v5), http://127.0.0.1:8156/recife/v2.html (painel com login de demonstração) e http://127.0.0.1:8156/recife/v1.html (abas).
6. **Página 2 · Para onde vai o lixo** (botão no topo ou http://127.0.0.1:8156/recife/destino.html): para onde vai cada tipo de lixo, programas de descarte fora das listas abertas, bairros sem ponto público de descarte (mapa), o 156 nas categorias de Nova York, o teste da prefeitura (Saíra), o projeto da Fundação Ellen MacArthur, outras cidades, o que falta saber e as fontes. Número de fonte externa traz o selo "fonte externa". Os dados vêm de `/api/pagina-destino` (notebook 29).

### Chave da API de mapas (opcional)

A página 2 já está pronta para calcular quantos moradores ficam a até 15 minutos a pé de um ponto de descarte. Para isso:

1. Crie uma conta grátis em https://myprojects.geoapify.com, crie um projeto e copie a API key.
2. Copie `.env.example` para `.env` na raiz e cole a chave em `GEOAPIFY_API_KEY=`. O `.env` não vai para o GitHub.
3. Rode `python pipeline/executar.py 05 29` (ou, no Docker, `docker compose --profile pipeline run --rm pipeline`). Sem a chave, o notebook 05 só avisa e segue.

A API só recebe endereços e coordenadas de equipamentos públicos; nada do 156 nem de pessoas. A atribuição exigida ("Powered by Geoapify" e OpenStreetMap) aparece na página.

## Pipeline de dados

Para refazer Bronze → Silver → Gold, confira os caminhos e os insumos no [catálogo Bronze](data/bronze/_catalogo_bronze.csv). A execução completa exige, entre outros arquivos, os CSVs da Defesa Civil em `data/bronze/_restrito/defesa_civil/2026-11-11/`. Obtenha esses arquivos com a equipe pelo canal interno e mantenha `_restrito/` fora do Git.

Em clones novos, o Git mantém os finais de linha dos CSVs e GeoJSONs conforme o catálogo. Se uma pasta clonada antes desse ajuste falhar na conferência de hash ou tamanho do Bronze, use um clone novo e recoloque os insumos restritos antes de executar o pipeline.

Com Docker Desktop aberto, rode:

```powershell
docker compose --profile pipeline run --rm --build pipeline
```

Se estiver usando Python no Windows, rode depois de instalar as dependências:

```powershell
.\.venv\Scripts\python.exe pipeline\executar.py
```

O pipeline atualiza as saídas gravadas nos notebooks e gera `data/silver/`, `data/gold/` e `data/validacao/`. O notebook 28 gera `data/gold/dados_publicos_resumo.json`, que é tudo o que a página 1 mostra (a página relê o arquivo sozinha). Para refazer só o resumo e a validação pelo Python, use `.\.venv\Scripts\python.exe pipeline\executar.py 28 90` depois que as etapas anteriores estiverem prontas. Se o servidor já estiver rodando, reinicie-o para carregar os dados atualizados.

## Testes

A suíte usa arquivos de Gold e Silver. Com essas camadas prontas, escolha o comando do seu ambiente:

```powershell
docker compose --profile testes run --rm --build testes
```

```powershell
.\.venv\Scripts\python.exe -m pytest tests
```

`tests/test_front.py` confere que a API entrega cada recorte da página igual à tabela Gold de origem, que o front não tem número escrito à mão e que os textos fixos de interpretação continuam verdadeiros com os dados atuais.

O teste de ponta a ponta é opcional. Ele também troca um número na resposta da API e confere que a página muda. Com o servidor rodando e o front montado, instale o Playwright pelo `requirements.txt` e rode:

```powershell
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m playwright install chromium
.\.venv\Scripts\python.exe tests\e2e_interface.py http://127.0.0.1:8156
```

## Estrutura

```
WasteStack/
├── web/                         front "Recife em Dados" (React + Vite): só lê a API
│   ├── src/api.js               única entrada de dados (/api/dados-publicos)
│   ├── src/blocos/              um arquivo por bloco da página (01 Pulso … 10 Apêndice)
│   ├── src/componentes/         figura, barras, mapa das RPAs, topo e índice
│   ├── src/estilos/             design system "Caderno cívico" e fontes locais (OFL)
│   └── dist/                    front montado por "npm run build" (fora do Git; o FastAPI serve)
├── app/
│   ├── servidor.py              API local (FastAPI); a raiz serve o front de web/dist
│   └── static/recife/           protótipos do Claude Design (histórico) e a página 2 (destino.html)
│       ├── fontes-caderno-civico/  fontes do v5 (Newsreader, Public Sans, IBM Plex Mono) servidas localmente
│       ├── _ds/…/styles.css     sistema visual Organic do v2 e v1, com as fontes Caprasimo e Figtree locais
│       └── vendor/              React 18.3.1 e Babel 7.29.0 locais (as mesmas versões que o design pede)
├── data/
│   ├── bronze/                  dados brutos por fonte e lote; _restrito/ fora do Git
│   ├── silver/                  gerada pelo pipeline (fora do Git)
│   ├── gold/                    gerada pelo pipeline; vai para o Git (sem dado pessoal)
│   ├── operacional/             banco local do protótipo anterior (fora do Git)
│   └── validacao/               evidências das verificações e capturas de tela (fora do Git)
├── src/wastestack/              lógica compartilhada (bronze, território, silver, gold, motor, dados_publicos, validação)
├── notebooks/                   uma etapa por notebook (ver notebooks/README.md)
├── pipeline/executar.py         roda os notebooks em ordem, sem Jupyter
├── tests/                       pytest e teste da interface
├── Dockerfile  docker-compose.yml  .dockerignore  requirements-app.txt
└── requirements.txt             ambiente completo de desenvolvimento
```

O protótipo de 11/11 (reporte, confirmação, motor e painel do gestor) continua no código e acessível em `/prototipo-anterior`, como histórico. Ele não faz parte do MVP atual.

## Escolhas técnicas

- **Pipeline:** Python + GeoPandas + H3 + DuckDB, Parquet/GeoParquet; medidas em SIRGAS 2000 / UTM 25S (EPSG:31985).
- **Back-end:** FastAPI (`app/servidor.py`), na mesma linguagem do pipeline: a API usa as funções de `src/wastestack/` e entrega o resumo do notebook 28, com compressão gzip.
- **Front:** React 18 + Vite (`web/`). Gráficos e mapa em SVG feitos no próprio código, sem biblioteca de gráficos; o mapa usa os contornos das RPAs e dos bairros que a API entrega (simplificados a ~40 m). O layout segue o protótipo v5 do Claude Design.
- **v5 (16/11/2026):** montado a partir do export standalone "Recife em Dados v5", com o orçamento na abertura e um bloco próprio para a simulação. Os números são conferidos com o pipeline (`tests/test_prototipo.py`). Correções de dado no texto do design: a base do waffle da recorrência (12.849 chamados de jan–mai/2026, não 12.267 localizados), a faixa de km de via do teste de partida (430 a 487 km, não ≈ 480 em todos), a explicação da área de lona (6,93 mi m² = todas as ações; 6,38 mi m² = só lona), o cálculo do controle de eficiência (a partir de R$ 309,33 mi) e os valores de contraste citados no apêndice. "Exportar relatório" abre a impressão do navegador.
- **Sem serviços externos:** a página não acessa CDN, Google Fonts nem mapas de terceiros (conferido no teste da interface).
- **Docker:** dois estágios (`node:22-slim` monta o front; `python:3.12-slim` roda a aplicação), usuário sem privilégios, dados por volume, porta só local.

## Regras de privacidade

- **Bronze não muda:** originais com dado pessoal ficam em `data/bronze/_restrito/` (fora do Git). No 156, `NUMERO` foi esvaziada antes do Bronze; na drenagem, a autoria foi retirada (o que não certifica anonimização).
- **Página:** só números agregados (cidade, bairro, RPA, categoria). Nenhuma rua do 156, nenhuma comunidade nomeada, nenhuma ação da Defesa Civil por rua e dia.
- **Regras públicas:** rua com 10+ endereços e 10+ registros; hexágono com 5+ registros de 3+ endereços; mês fechado; "menos de 5"; CIS sem ranking nominal. Sem `NUMERO`, o 156 não permite comprovar endereços distintos.

## Fontes

Portal de Dados Abertos do Recife: https://dados.recife.pe.gov.br · IBGE: Censo 2022 (Agregados por Bairro) e Malha Municipal Digital 2025. Proveniência, hashes e datas em `data/bronze/_catalogo_bronze.csv` e `data/bronze/_recebimentos/`. Fontes Caprasimo e Figtree (v2 e v1) e Newsreader, Public Sans e IBM Plex Mono (v5): SIL Open Font License 1.1 (licenças em `app/static/recife/_ds/…/fontes/` e `app/static/recife/fontes-caderno-civico/`).
