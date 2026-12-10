# WasteStack

Plataforma de geointeligência (*Cleantech*) para monitoramento e gestão preditiva de resíduos sólidos urbanos. Nosso objetivo é substituir o modelo tradicional de limpeza urbana — predominantemente reativo — por operações orientadas a dados, reduzindo custos operacionais para o poder público (**B2G**) e entregando rastreabilidade auditável para logística reversa e conformidade ESG no setor privado (**B2B**).

**Meta 2028:** cobrir os pontos críticos de descarte irregular do Recife com monitoramento contínuo, reduzindo em 15% o volume de resíduos que chega aos canais nesses trechos.

---

## MVP atual: WasteTrace

O **WasteTrace** é a aplicação web interativa da WasteStack focada no Recife. Ele traduz planilhas densas de dados públicos (como a Central 156) em um mapa acessível para cidadãos e gestores identificarem onde o acúmulo de resíduos se repete — especialmente nas faixas marginais de rios e canais.

### O que já funciona
* **Mapa interativo em MapLibre GL:** renderização fluida com controles de zoom, bússola e modo tela cheia.
* **Classificação inteligente do 156:** filtra serviços ligados a resíduos (com exclusão de falsos positivos), corrige a gramática das descrições e agrupa chamados em um raio de ~11 metros.
* **Leitura visual em duas camadas:** 5 símbolos distintos por categoria de serviço (*Entulho e remoção*, *Canais e drenagem*, *Ponto crítico e fiscalização*, *Capinação e varrição* e *Coleta e equipamentos*) com cor e tamanho escalados pela recorrência do foco.
* **Camadas territoriais via API:** sobreposição dos limites oficiais dos bairros e das faixas marginais de rios e canais do Recife servidas pelo back-end (`/api/mapa/base`).
* **Tema claro/escuro sincronizado:** alternância entre página e mapa preservando zoom e posição da câmera.
* **Repertório acessível:** contextualização dos dados do Recife e do Brasil em linguagem clara logo abaixo do mapa.

---

## Como rodar localmente

Clone o repositório e acesse a pasta do projeto:

```powershell
git clone [https://github.com/mtojald/WasteStack.git](https://github.com/mtojald/WasteStack.git)
cd WasteStack
```

> **Sobre os dados:** a pasta `data/gold/` já vem versionada no repositório com tabelas agregadas (sem dados pessoais) para que a API e as camadas territoriais funcionem logo após o clone. Insumos brutos sensíveis ficam fora do Git em `data/bronze/_restrito/`.

### Opção 1 — Python + Node.js

**Pré-requisitos:** Python 3.12 e Node.js 22 LTS.

1. Crie o ambiente virtual e instale as dependências do back-end:
   ```powershell
   py -3.12 -m venv .venv
   .\.venv\Scripts\python.exe -m pip install -r requirements-app.txt
   ```

2. Instale as dependências do front-end e gere o build:
   ```powershell
   cd web
   npm install
   npm run build
   cd ..
   ```

3. Suba o servidor FastAPI:
   ```powershell
   .\.venv\Scripts\python.exe -m app.servidor
   ```

4. Acesse **`http://127.0.0.1:8156`** no navegador.

Para desenvolver no front com *hot reload*, mantenha o servidor Python rodando e execute `npm run dev` dentro de `web/` (acesso em `http://127.0.0.1:5173`, com proxy automático para `/api`).

### Opção 2 — Docker Desktop

Com o Docker Desktop aberto:

```powershell
docker compose up -d --build app
docker compose ps
```

A aplicação ficará disponível em **`http://127.0.0.1:8156`**. Para encerrar: `docker compose down`.

---

## Arquitetura e stack

* **Front-end (`web/`):** React 18, Vite, MapLibre GL JS e PapaParse.
* **Back-end (`app/`):** Python 3.12 e FastAPI (`app/servidor.py`), servindo o build de `web/dist/` e as camadas geográficas da API (`/api/mapa/base`, `/api/saude`).
* **Pipeline espacial (`src/wastestack/`, `notebooks/`, `pipeline/`):** Python, GeoPandas, H3 e DuckDB sobre Parquet/GeoParquet (projeção SIRGAS 2000 / UTM 25S — `EPSG:31985`).
* **Infraestrutura:** Docker em dois estágios (`node:22-slim` para build do front + `python:3.12-slim` para execução).

### Estrutura do repositório

```text
WasteStack/
├── web/                              # Front-end WasteTrace (React + Vite)
│   ├── src/
│   │   ├── App.jsx                   # Layout principal, tema e repertório de dados
│   │   ├── componentes/
│   │   │   ├── MapaWasteTrace.jsx    # Motor MapLibre, filtros, popups e camadas
│   │   │   └── servicos156.js        # Classificação, gramática e ícones vetoriais
│   │   └── estilos/base.css          # Design system e temas claro/escuro
│   └── dist/                         # Build gerado pelo Vite (fora do Git)
├── app/
│   └── servidor.py                   # API FastAPI e servidor do front-end
├── data/
│   ├── bronze/                       # Dados brutos por fonte (_restrito/ fora do Git)
│   ├── silver/                       # Camada intermediária (fora do Git)
│   └── gold/                         # Tabelas e geo-camadas agregadas (versionadas)
├── src/wastestack/                   # Lógica compartilhada de ingestão, território e validação
├── notebooks/                        # Etapas do pipeline Bronze → Silver → Gold
├── pipeline/executar.py              # Executor sequencial do pipeline
├── tests/                            # Suíte de testes automatizados (pytest)
├── Dockerfile
└── docker-compose.yml
```

---

## Pipeline de dados e testes

Para reprocessar as camadas `Bronze → Silver → Gold` (consulte os insumos em `data/bronze/_catalogo_bronze.csv`):

```powershell
# Via Python
.\.venv\Scripts\python.exe pipeline\executar.py

# Ou via Docker
docker compose --profile pipeline run --rm --build pipeline
```

Para rodar a suíte de testes do pipeline e da API:

```powershell
.\.venv\Scripts\python.exe -m pytest tests
```

---

## Privacidade e governança de dados

* **Dados restritos fora do versionamento:** arquivos originais com informações sensíveis permanecem apenas em `data/bronze/_restrito/` (ignorado pelo Git).
* **Minimização na origem:** campos de identificação direta (como `NUMERO` na base do 156) são removidos antes da camada Bronze.
* **Saídas agregadas:** a camada Gold expõe apenas recortes agregados e geometrias territoriais, sem identificação individual de moradores ou imóveis.

---

## Equipe (Grupo 9 — CESAR School)

| Integrante | Papel |
| :--- | :--- |
| **Breno Pereira de Oliveira Lima** | Data Analyst |
| **Davi de Lucena Costa** | FrontEnd Developer & Design Engineer |
| **Dávila Peixoto Reis** | BackEnd Developer |
| **Diego Ferreira Magnata** | Software Architect |
| **João Pedro Patriota Carvalho** | Data Engineer |
| **João Pedro Pessôa Primo** | Full Stack Developer & QA Tester |
| **Miguel Tojal Duarte** | Software & DevOps Engineer |
| **Walter Maia Santiago Neto** | Documenter |

---

## Fontes de dados e referências

* **Portal de Dados Abertos do Recife (Central 156 / Emlurb):** solicitações de limpeza urbana, entulho, capinação, canais e malha territorial (`dados.recife.pe.gov.br`).
* **IBGE:** Censo Demográfico 2022 e Malha Municipal Digital.
* **ABREMA:** Panorama dos Resíduos Sólidos no Brasil (2024).
* **Marco legal:** Política Nacional de Resíduos Sólidos — Lei nº 12.305/2010 e Decreto nº 10.936/2022.
* **Site institucional do projeto:** [WasteStack — CESAR School](https://sites.google.com/cesar.school/wastestack)