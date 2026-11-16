# WasteStack — dados públicos de resíduos do Recife

Projeto da startup WasteStack (Grupo 9).

**MVP atual: "Recife em Dados" v5 (16/11/2026)**, um relatório de uma página, em 10 blocos, sobre o que os dados públicos dizem da limpeza da cidade. O perfil **Gestor** ou **Cidadão** é escolhido no topo da página: o gestor vê as fontes técnicas de cada figura e o botão **Exportar relatório** (abre a impressão do navegador, para salvar em PDF). O visual é o design da equipe (Claude Design, sistema "Caderno cívico"), com as correções de dados descritas abaixo. Os números vêm do pipeline Bronze → Silver → Gold, e um teste confere cada número escrito no design. As versões anteriores do design continuam em `/recife/v2.html` (painel com login de demonstração, 12/11) e `/recife/v1.html` (abas).

Os dados abertos do Recife (Central 156, Área urbana, Faixas Marginais, CIS, Defesa Civil, coleta, descarte, feiras, LOA) e o Censo 2022 são a base. Registros e chamados não são toneladas de lixo; cada achado traz fonte, período e ressalvas.

> **Versão local de demonstração.** Nada está publicado. O login do protótipo é de demonstração: valida o formato do e-mail e da senha na própria página, não é controle de acesso.

## Como abrir

### Opção 1 — Python (Windows, PowerShell, na raiz do repositório)

```powershell
.venv\Scripts\activate
pip install -r requirements.txt            # só na primeira vez
python -m app.servidor                     # abre em http://127.0.0.1:8156
```

Na primeira vez no Windows/OneDrive, o carregamento das bibliotecas pode levar alguns minutos: espere a mensagem com o endereço (não aperte Ctrl+C).

### Opção 2 — Docker (Docker Desktop instalado)

```powershell
docker compose up --build                  # abre em http://127.0.0.1:8156
docker compose --profile pipeline run --rm pipeline   # refaz Bronze -> Silver -> Gold -> validação
docker compose --profile testes run --rm testes       # testes da API e do protótipo
```

O Docker usa as pastas `data/` e `config/` do seu computador (volume): o que o pipeline gera fica aqui. A porta é publicada só em `127.0.0.1`, então nada fica exposto na rede. As dependências da imagem estão em `requirements-app.txt` (sem Jupyter, Playwright e matplotlib, que são de desenvolvimento).

## Sequência curta para revisar

1. Abra http://127.0.0.1:8156. A página abre no perfil **Gestor** (botões **Gestor** e **Cidadão** no topo).
2. Percorra os 10 blocos pelo índice da esquerda: pulso da cidade, orçamento e custo, atendimento, recorrência, território e RPAs, morro/rio/encosta, carência × reclamação, descarte e redes, **Leia com cuidado** e o apêndice da equipe.
3. O gestor vê **Exportar relatório** e a fonte de cada figura ("Fonte · notebooks …").
4. Clique em **Cidadão**: a mesma página, sem exportação e sem as fontes técnicas.
5. Versões anteriores do design: http://127.0.0.1:8156/recife/v2.html (painel com login de demonstração) e http://127.0.0.1:8156/recife/v1.html (abas).

## Pipeline de dados

```powershell
python pipeline\executar.py                # cadeia inteira: notebooks 01 a 28 e 90 (alguns minutos)
python pipeline\executar.py 28 90          # só o resumo da página e a validação
python -m pytest tests                     # 19 testes (API, regras, protótipo)
```

O notebook `28_gold_dados_publicos` gera `data/gold/dados_publicos_resumo.json`, com os números de cada tema. Ele lê a Silver, as Gold e as validações já gravadas pelo pipeline. O teste `tests/test_prototipo.py` exige que cada número escrito no design seja igual ao desse resumo. Se os dados mudarem, o teste falha e avisa que o protótipo precisa ser atualizado.

Teste de ponta a ponta pela tela (opcional; precisa do servidor rodando e do Chromium do Playwright):

```powershell
python -m playwright install chromium      # só na primeira vez
python tests\e2e_interface.py http://127.0.0.1:8156
```

## Estrutura

```
Waste_Stack/
├── app/
│   ├── servidor.py              API local (FastAPI); a raiz abre o protótipo
│   └── static/recife/           protótipo "Recife em Dados" (design da equipe): index.html (v5), v2.html e v1.html (abas)
│       ├── fontes-caderno-civico/  fontes do v5 (Newsreader, Public Sans, IBM Plex Mono) servidas localmente
│       ├── _ds/…/styles.css     sistema visual Organic do v2 e v1, com as fontes Caprasimo e Figtree locais
│       └── vendor/              React 18.3.1 e Babel 7.29.0 locais (as mesmas versões que o design pede)
├── data/
│   ├── bronze/                  dados brutos por fonte e lote; _restrito/ fora do Git
│   ├── silver/  gold/           geradas pelo pipeline (fora do Git)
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
- **Interface:** o layout da v5 do Claude Design é servido com as fontes e bibliotecas locais.
- **v5 (16/11/2026):** montado a partir do export standalone "Recife em Dados v5", com o orçamento na abertura e um bloco próprio para a simulação. Os números são conferidos com o pipeline (`tests/test_prototipo.py`). Correções de dado no texto do design: a base do waffle da recorrência (12.849 chamados de jan–mai/2026, não 12.267 localizados), a faixa de km de via do teste de partida (430 a 487 km, não ≈ 480 em todos), a explicação da área de lona (6,93 mi m² = todas as ações; 6,38 mi m² = só lona), o cálculo do controle de eficiência (a partir de R$ 309,33 mi) e os valores de contraste citados no apêndice. "Exportar relatório" abre a impressão do navegador.
- **Sem serviços externos:** a página não acessa CDN, Google Fonts nem mapas de terceiros (conferido no teste da interface).
- **Docker:** imagem `python:3.12-slim`, usuário sem privilégios, dados por volume, porta só local.

## Regras de privacidade

- **Bronze não muda:** originais com dado pessoal ficam em `data/bronze/_restrito/` (fora do Git). No 156, `NUMERO` foi esvaziada antes do Bronze; na drenagem, a autoria foi retirada (o que não certifica anonimização).
- **Página:** só números agregados (cidade, bairro, RPA, categoria). Nenhuma rua do 156, nenhuma comunidade nomeada, nenhuma ação da Defesa Civil por rua e dia.
- **Regras públicas:** rua com 10+ endereços e 10+ registros; hexágono com 5+ registros de 3+ endereços; mês fechado; "menos de 5"; CIS sem ranking nominal. Sem `NUMERO`, o 156 não permite comprovar endereços distintos.

## Fontes

Portal de Dados Abertos do Recife: https://dados.recife.pe.gov.br · IBGE: Censo 2022 (Agregados por Bairro) e Malha Municipal Digital 2025. Proveniência, hashes e datas em `data/bronze/_catalogo_bronze.csv` e `data/bronze/_recebimentos/`. Fontes Caprasimo e Figtree (v2 e v1) e Newsreader, Public Sans e IBM Plex Mono (v5): SIL Open Font License 1.1 (licenças em `app/static/recife/_ds/…/fontes/` e `app/static/recife/fontes-caderno-civico/`).
