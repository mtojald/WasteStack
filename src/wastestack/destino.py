"""Página 2 do MVP: "Para onde vai o lixo do Recife e o que outras cidades fazem".

`gerar_resumo_destino()` roda no notebook 29. Junta duas coisas, sempre separadas e identificadas:

1. **Dados do pipeline** (Silver): pontos públicos de descarte, população do Censo 2022 e pedidos do 156.
   As contas são feitas aqui; nenhum número desses é digitado à mão.
2. **Fonte externa** (Bronze `contexto_externo/`): notícias, auditoria do TCE-PE, páginas de outras cidades.
   Cada linha cita a fonte (`fontes.csv`). A página mostra o selo "fonte externa" nesses números.

Saída só agregada (cidade, RPA, bairro, tipo de serviço): sem ruas, sem pessoas, sem endereços do 156.
Conteúdo de comparação por bairro de pedidos de entulho fica marcado `so_gestor` (regra 2 da Diretriz:
nada de ranking de sujeira para o cidadão).
"""
import csv
import json
from datetime import datetime, timezone
from pathlib import Path

import pandas as pd

from .config import BRONZE, EPSG_METROS, GOLD, SILVER

CONTEXTO = BRONZE / "contexto_externo" / "2026-11-18"
GEOAPIFY = BRONZE / "geoapify"
ARQUIVO = "pagina_destino_resumo.json"
PERIODO_156 = ("2024-01-01", "2026-06-01")   # jan/2024 a mai/2026 (meses completos)
ROTULO_PERIODO_156 = "jan/2024 a mai/2026"
POP_MIN_CORRELACAO = 2000                     # bairros muito pequenos distorcem a taxa por morador
LISTAS = ("fontes", "servicos_156", "bairros")
MATERIAIS = {"reciclaveis": "Recicláveis", "entulho": "Entulho", "volumosos": "Volumosos", "poda": "Poda",
             "organico": "Orgânico", "eletronicos": "Eletrônicos", "pilhas": "Pilhas", "lampadas": "Lâmpadas",
             "oleo": "Óleo de cozinha", "pneus": "Pneus", "medicamentos": "Medicamentos"}
RPA_NOME = {1: "Centro", 2: "Norte", 3: "Noroeste", 4: "Oeste", 5: "Sudoeste", 6: "Sul"}


# ------------------------------------------------------------------ leitura
def ler_contexto(pasta=CONTEXTO):
    """Lê os CSVs de fonte externa (separador ;). Colunas de lista usam | entre os itens."""
    saida = {}
    for arq in sorted(Path(pasta).glob("*.csv")):
        with open(arq, encoding="utf-8", newline="") as fh:
            linhas = list(csv.DictReader(fh, delimiter=";"))
        for linha in linhas:
            for k in LISTAS:
                if k in linha:
                    linha[k] = [x.strip() for x in (linha[k] or "").split("|") if x.strip()]
        saida[arq.stem] = linhas
    return saida


def _r(v, casas=1):
    return None if v is None or pd.isna(v) else round(float(v), casas)


def correlacao_postos(a, b):
    """Correlação de Spearman (correlação dos postos), sem depender do SciPy."""
    return round(float(pd.Series(a).rank().corr(pd.Series(b).rank())), 2)


def _forca(r):
    a = abs(r)
    return "sem relação" if a < 0.2 else "fraca" if a < 0.4 else "moderada" if a < 0.6 else "forte"


# ------------------------------------------------------------------ pontos e bairros
def pontos_por_bairro(pontos, bairros):
    """Conta pontos por bairro. Os pontos sem coordenada entram pelo bairro escrito na fonte, se o nome for exato."""
    nome_para_codigo = dict(zip(bairros.bairro_nome, bairros.bairro_codigo))
    codigo = pontos.bairro_codigo.copy()
    pendente = codigo.isna()
    codigo[pendente] = pontos.loc[pendente, "bairro_fonte"].map(nome_para_codigo)
    nao_atribuidos = pontos.loc[pendente & codigo.isna(), "bairro_fonte"].tolist()
    return codigo.value_counts(), int(pendente.sum()), nao_atribuidos


def desenho_svg(bairros, pontos, largura=420, tolerancia_m=40):
    """Contornos simplificados dos bairros e posição dos pontos públicos, já na escala do SVG da página."""
    b = bairros.to_crs(EPSG_METROS)
    b = b.assign(geometry=b.geometry.simplify(tolerancia_m, preserve_topology=True))
    minx, miny, maxx, maxy = b.total_bounds
    esc = largura / (maxx - minx)
    altura = round((maxy - miny) * esc, 1)

    def xy(x, y):
        return round((x - minx) * esc, 1), round((maxy - y) * esc, 1)

    def anel(coords):
        pts = [xy(x, y) for x, y in coords]
        return "M" + "L".join(f"{x} {y}" for x, y in pts) + "Z"

    def caminho(geom):
        partes = getattr(geom, "geoms", [geom])
        return "".join(anel(p.exterior.coords) + "".join(anel(i.coords) for i in p.interiors) for p in partes)

    contornos = []
    for _, r in b.iterrows():
        lx, ly = xy(*r.geometry.representative_point().coords[0])
        contornos.append({"codigo": str(r.bairro_codigo), "d": caminho(r.geometry), "lx": lx, "ly": ly})
    p = pontos[pontos.geometry.notna()].to_crs(EPSG_METROS)
    marcas = [{"x": xy(g.x, g.y)[0], "y": xy(g.x, g.y)[1], "tipo": t} for g, t in zip(p.geometry, p.tipo)]
    return {"w": float(largura), "h": float(altura), "bairros": contornos, "pontos": marcas}


# ------------------------------------------------------------------ isócronas (Geoapify)
def achar_isocronas(pasta=GEOAPIFY, minutos=15):
    """Último arquivo de isócronas a pé gravado no Bronze pelo notebook 05 (ou None se ainda não houver)."""
    arquivos = sorted(Path(pasta).glob(f"*/isocronas_{minutos}min_pe.geojson"))
    return arquivos[-1] if arquivos else None


def cobertura_isocronas(bairros, populacao, isocronas):
    """População estimada a pé de um ponto: população do bairro × fração da área do bairro dentro das isócronas.

    É uma estimativa (supõe a população espalhada por igual no bairro). `isocronas` é um GeoDataFrame em WGS84.
    """
    b = bairros.to_crs(EPSG_METROS).merge(populacao[["bairro_codigo", "populacao"]], on="bairro_codigo")
    area = isocronas.to_crs(EPSG_METROS).geometry.union_all() if hasattr(isocronas.geometry, "union_all") \
        else isocronas.to_crs(EPSG_METROS).geometry.unary_union
    frac = b.geometry.intersection(area).area / b.geometry.area
    b = b.assign(fracao=frac.clip(0, 1), coberta=lambda x: x.populacao * x.fracao)
    total = float(b.populacao.sum())
    return {
        "populacao_coberta": int(round(b.coberta.sum())),
        "pct_coberta": _r(100 * b.coberta.sum() / total),
        "bairros_menos_de_10pct": sorted(b.loc[b.fracao < 0.10, "bairro_nome"].tolist()),
        "metodo": "população do bairro × fração da área do bairro a até 15 min a pé de um ponto (estimativa)",
    }


# ------------------------------------------------------------------ resumo
def gerar_resumo_destino(silver=SILVER, gold=GOLD, contexto=CONTEXTO, geoapify=GEOAPIFY, gravar=True):
    import geopandas as gpd

    silver, gold = Path(silver), Path(gold)
    ctx = ler_contexto(contexto)
    fontes = {f["id"]: f for f in ctx["fontes"]}
    for nome, linhas in ctx.items():
        for linha in linhas:
            for fid in linha.get("fontes", []) + ([linha["fonte"]] if linha.get("fonte") else []):
                if fid not in fontes:
                    raise ValueError(f"{nome}: fonte {fid} não está em fontes.csv")

    bairros = gpd.read_parquet(silver / "territorio_bairro.parquet")
    pop = pd.read_parquet(silver / "populacao_bairro.parquet")
    pontos = gpd.read_parquet(silver / "ponto_descarte.parquet")
    o = pd.read_parquet(silver / "ocorrencia_156.parquet")
    o = o[(o.data_demanda >= PERIODO_156[0]) & (o.data_demanda < PERIODO_156[1])]
    servico = o.servico_descricao.str.strip()

    # ---- 01 destino por tipo (pontos nas listas abertas vêm da Silver)
    contagem_material = {k: int(pontos[k].sum()) for k in MATERIAIS}
    destino = []
    for linha in ctx["destino_por_tipo"]:
        col = linha["coluna_material"]
        destino.append({**{k: linha[k] for k in ("ordem", "tipo", "onde_entregar", "destino", "situacao_destino", "observacao", "fontes")},
                        "pontos_listas": contagem_material.get(col) if col else None,
                        "material": MATERIAIS.get(col)})
    fatos = {f["id"]: {**f, "valor": float(f["valor"])} for f in ctx["fatos"]}

    # ---- 02 programas fora das listas abertas
    arruda = pontos[(pontos.tipo == "ecoestação") & pontos.nome.str.contains("Arruda", case=False, na=False)]
    programas = ctx["programas"]

    # ---- 03 quem está longe do descarte
    por_bairro, pendentes, nao_atribuidos = pontos_por_bairro(pontos, pop)
    tb = pop[["bairro_codigo", "bairro_nome", "rpa", "populacao"]].copy()
    tb["pontos"] = tb.bairro_codigo.map(por_bairro).fillna(0).astype(int)
    entulho = o[servico.isin(["REMOCAO DE ENTULHOS"])].groupby("bairro_chave").size()
    tb["entulho"] = pop.bairro_chave.map(entulho).fillna(0).astype(int)
    tb["entulho_10k"] = 1e4 * tb.entulho / tb.populacao
    sem = tb[tb.pontos == 0].sort_values("populacao", ascending=False)
    rpa = tb.groupby("rpa").agg(populacao=("populacao", "sum"), pontos=("pontos", "sum")).reset_index()
    rpa["pontos_10k"] = (1e4 * rpa.pontos / rpa.populacao).round(1)
    iso = achar_isocronas(geoapify)
    cobertura = None
    if iso is not None:
        cobertura = {**cobertura_isocronas(bairros, pop, gpd.read_file(iso)),
                     "arquivo": iso.as_posix().split("data/", 1)[-1]}
    longe = {
        "bairros_total": int(len(tb)), "bairros_sem_ponto": int(len(sem)),
        "populacao_sem_ponto": int(sem.populacao.sum()), "populacao_total": int(tb.populacao.sum()),
        "pct_populacao_sem_ponto": _r(100 * sem.populacao.sum() / tb.populacao.sum()),
        "pontos_total": int(len(pontos)), "pontos_sem_coordenada": pendentes, "pontos_nao_atribuidos": nao_atribuidos,
        "lista_sem_ponto": [{"bairro": r.bairro_nome, "rpa": int(r.rpa), "populacao": int(r.populacao)} for r in sem.itertuples()],
        "por_rpa": [{"rpa": int(r.rpa), "nome": RPA_NOME[int(r.rpa)], "populacao": int(r.populacao), "pontos": int(r.pontos),
                     "pontos_10k": float(r.pontos_10k)} for r in rpa.itertuples()],
        "cobertura_a_pe": cobertura,
        "so_gestor": {
            "sem_ponto_mais_entulho": [{"bairro": r.bairro_nome, "rpa": int(r.rpa), "populacao": int(r.populacao),
                                        "entulho_10k": _r(r.entulho_10k)}
                                       for r in sem[sem.populacao >= POP_MIN_CORRELACAO].sort_values("entulho_10k", ascending=False).head(5).itertuples()],
        },
    }

    # ---- 04 o que o 156 diz sobre o lixo (equivalência com o 311 de Nova York)
    tb_rpa = pop.groupby("rpa").populacao.sum()
    tb_rpa.index = tb_rpa.index.astype(int)
    rpa_num = pd.to_numeric(o.rpa, errors="coerce")
    leitura = []
    for linha in ctx["equivalencia_156_311"]:
        m = servico.isin(linha["servicos_156"])
        por_rpa = o[m].groupby(rpa_num[m]).size()
        por_rpa.index = por_rpa.index.astype(int)
        por_rpa = por_rpa.reindex(tb_rpa.index, fill_value=0)
        leitura.append({**{k: linha[k] for k in ("ordem", "ny", "rotulo", "leitura", "servicos_156")},
                        "pedidos": int(m.sum()),
                        "por_10k": _r(1e4 * m.sum() / tb_rpa.sum()),
                        "por_rpa_10k": [{"rpa": int(k), "valor": _r(1e4 * v / tb_rpa[k])} for k, v in por_rpa.items()]})
    cat = {linha["ordem"]: servico.isin(linha["servicos_156"]) for linha in ctx["equivalencia_156_311"]}
    taxa = pd.DataFrame({k: o[m].groupby("bairro_chave").size() for k, m in cat.items()})
    taxa = pop.set_index("bairro_chave")[["populacao", "bairro_codigo"]].join(taxa).fillna(0)
    taxa["pontos"] = taxa.bairro_codigo.map(por_bairro).fillna(0)
    taxa = taxa[taxa.populacao >= POP_MIN_CORRELACAO]
    por10k = lambda c: 1e4 * taxa[c] / taxa.populacao
    pares = [("Denúncia de dengue × pedido de remoção de entulho", por10k("4"), por10k("3")),
             ("Pedido de remoção de entulho × pontos de descarte", por10k("3"), por10k("pontos")),
             ("Pedido de coleta seletiva × pontos de descarte", por10k("5"), por10k("pontos"))]
    correlacoes = [{"par": p, "r": correlacao_postos(a, b), "forca": _forca(correlacao_postos(a, b))} for p, a, b in pares]

    # ---- 05 e 06 iniciativas na cidade
    inic = {i["id"]: i for i in ctx["iniciativas"]}
    top = tb.sort_values("entulho", ascending=False).reset_index(drop=True)
    posicao = {r.bairro_nome: i + 1 for i, r in top.iterrows()}
    saira_bairros = inic["saira"]["bairros"]
    desconhecidos = [b for b in saira_bairros if b not in posicao]
    if desconhecidos:
        raise ValueError(f"bairros do piloto Saíra fora da Silver: {desconhecidos}")
    top10 = top.head(10).bairro_nome.tolist()
    inic["saira"]["so_gestor"] = {
        "piloto_no_top10_entulho": sorted([b for b in saira_bairros if b in top10], key=posicao.get),
        "top10_entulho": top10,
        "posicao_piloto": sorted([{"bairro": b, "posicao": posicao[b]} for b in saira_bairros], key=lambda x: x["posicao"]),
        "nota": "O piloto escolheu pontos críticos, não bairros: a comparação só indica onde o 156 concentra pedidos de remoção de entulho.",
    }

    # ---- mapa
    mapa = desenho_svg(bairros, pontos)
    valores = tb.set_index(tb.bairro_codigo.astype(str))
    for c in mapa["bairros"]:
        v = valores.loc[c["codigo"]]
        c.update(nome=v.bairro_nome, rpa=int(v.rpa), populacao=int(v.populacao), pontos=int(v.pontos))
    mapa["so_gestor"] = {"entulho_10k": {c: _r(v) for c, v in valores.entulho_10k.items()}}

    resumo = {
        "gerado_em": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "pagina": "Para onde vai o lixo do Recife e o que outras cidades fazem",
        "periodo_156": ROTULO_PERIODO_156,
        "destino": destino, "fatos": fatos,
        "programas": {"lista": programas, "recife_limpa_valor_no_mapa": arruda.nome.tolist()},
        "pontos_externos": ctx["pontos_externos"],
        "longe": longe, "mapa": mapa,
        "leitura_156": {"categorias": leitura, "correlacoes": correlacoes, "bairros_na_correlacao": int(len(taxa)),
                        "pop_minima": POP_MIN_CORRELACAO},
        "iniciativas": inic, "cidades": ctx["cidades"], "lacunas": ctx["lacunas"], "fontes": ctx["fontes"],
        "tecnico": {
            "api": "Geoapify", "variavel": "GEOAPIFY_API_KEY",
            "isocronas": "prontas" if iso is not None else "aguardando a chave da API",
            "pronto": ["Fontes externas guardadas com data e link", "Cálculo desta página no processamento de dados",
                       "Coleta pela API de mapas programada (sem chave, ela é pulada)", "Cálculo da população a pé já programado",
                       "Chave lida de um arquivo que não vai para o GitHub"],
            "falta": ["Criar a chave da Geoapify e pôr no arquivo .env", "Rodar a coleta da API e refazer esta página"],
            "so_gestor": {"notebooks": ["05_bronze_geoapify", "29_gold_pagina_destino"], "arquivo": f"data/gold/{ARQUIVO}"},
        },
        "so_gestor": {"fonte_tecnica": "Silver ocorrencia_156, ponto_descarte, populacao_bairro e territorio_bairro; Bronze contexto_externo/2026-11-18"},
    }
    if gravar:
        (gold / ARQUIVO).write_text(json.dumps(resumo, ensure_ascii=False, indent=1), encoding="utf-8")
    return resumo


def para_perfil_destino(resumo, perfil):
    """Tira tudo o que está em `so_gestor` quando o perfil é cidadão."""
    if perfil == "gestor":
        return resumo
    if isinstance(resumo, dict):
        return {k: para_perfil_destino(v, perfil) for k, v in resumo.items() if k != "so_gestor"}
    if isinstance(resumo, list):
        return [para_perfil_destino(v, perfil) for v in resumo]
    return resumo
