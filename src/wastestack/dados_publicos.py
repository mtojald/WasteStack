"""Página "Recife em Dados": resumo por tema gerado pelo pipeline.

`gerar_resumo()` roda no notebook 28: lê a Silver, as Gold e as validações já gravadas pelo pipeline e
escreve `data/gold/dados_publicos_resumo.json`. A API (`/api/dados-publicos`) entrega esse arquivo e o front
(`web/`) monta a página só com ele: nenhum número da página é digitado à mão. Saída só agregada (cidade, RPA,
bairro, regime, quartil, categoria): sem ruas, sem nomes de comunidades, sem ações da Defesa Civil por rua e dia.
"""
import json
from datetime import datetime, timezone
from pathlib import Path

import h3
import numpy as np
import pandas as pd

from .config import EPSG_METROS, EPSG_WGS84, GOLD, H3_RES, RAIZ, SILVER

TREINO_FIM, TESTE = "2025-08", ("2026-01", "2026-05")   # mesmos cortes do notebook 25
MESES_PT = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"]
MATERIAIS = [("reciclaveis", "Recicláveis"), ("eletronicos", "Eletrônicos"), ("oleo", "Óleo de cozinha"), ("entulho", "Entulho"),
             ("volumosos", "Volumosos"), ("poda", "Poda"), ("organico", "Orgânico"), ("pilhas", "Pilhas"), ("pneus", "Pneus"),
             ("lampadas", "Lâmpadas"), ("medicamentos", "Medicamentos")]
DIAS = ["seg", "ter", "qua", "qui", "sex", "sab", "dom"]
# Nomes oficiais das Regiões Político-Administrativas do Recife.
RPA_NOME = {1: "Centro", 2: "Norte", 3: "Noroeste", 4: "Oeste", 5: "Sudoeste", 6: "Sul"}
# Rótulos dos critérios do teste de partida (notebook 25), na ordem em que a página os mostra.
CRITERIOS_PARTIDA = [("ruas com mais histórico", "Ruas com mais histórico"), ("histórico simples", "Histórico simples (hexágono)"),
                     ("score v0 — cenário mais_demanda", "Score v0 · mais demanda"), ("score v0 — cenário equilibrado", "Score v0 · equilibrado"),
                     ("score v0 — cenário mais_risco", "Score v0 · mais risco")]
# Referência técnica de cada figura da página (vai só para o perfil gestor).
FIGURAS = {
    "02.1": "notebook 19 · mercado_orcamento_zeladoria", "03.1": "notebooks 12 e 21", "03.3": "notebooks 12 e 20",
    "04.1": "notebooks 20 e 25", "04.2": "notebook 25 · motor_teste_partida",
    "05.1": "notebooks 22, 25 e 26 · painel_drenagem, motor_features_h3, painel_fila_priorizada · contornos: Prefeitura do Recife (RPAs e bairros)",
    "05.2": "notebooks 10, 16, 17, 22 e 24", "06.1": "notebooks 22, 23 e 25", "06.2": "notebook 15 (saída agregada)",
    "06.3": "notebooks 13 e 26 · só chamados com coordenada", "07.1": "notebook 23", "07.2": "notebooks 21 e 25 · motor_auditoria_quartil",
    "08.1": "notebooks 14 e 24", "08.3": "notebook 16 · vigência das redes não confirmada",
}


def _json(pasta, nome):
    return json.loads((pasta / f"validacao_{nome}.json").read_text(encoding="utf-8"))


def _r(v, casas=1):
    return None if v is None or (isinstance(v, float) and np.isnan(v)) else round(float(v), casas)


def _mes(ts):
    """Timestamp -> "jun/2026"."""
    ts = pd.Timestamp(ts)
    return f"{MESES_PT[ts.month - 1]}/{ts.year}"


def _coords(geom, casas=4):
    """Geometria (Polygon/MultiPolygon) -> lista de polígonos [[anel], ...] com [lon, lat] arredondados."""
    polis = list(geom.geoms) if geom.geom_type == "MultiPolygon" else [geom]
    return [[[[round(x, casas), round(y, casas)] for x, y in anel.coords]
             for anel in [p.exterior, *p.interiors]] for p in polis if not p.is_empty]


def _mapa(bairros, tolerancia_m=40):
    """Contornos simplificados (~40 m) das 6 RPAs e dos 94 bairros, em WGS84, para o mapa da página.

    As RPAs saem da união dos bairros (Área urbana da Prefeitura, já na Gold). O rótulo de cada RPA fica no
    ponto mais interno do polígono (polylabel), para não cair fora de regiões recortadas.
    """
    import geopandas as gpd
    from shapely.ops import polylabel

    b = bairros.to_crs(EPSG_METROS)
    b["geometry"] = b.geometry.buffer(0)
    rpas = b.dissolve("rpa").reset_index()
    rpas["geometry"] = rpas.geometry.buffer(0).simplify(tolerancia_m, preserve_topology=True)
    b["geometry"] = b.geometry.simplify(tolerancia_m, preserve_topology=True)
    maior = lambda g: max(getattr(g, "geoms", [g]), key=lambda p: p.area)
    rot = gpd.GeoSeries([polylabel(maior(g), tolerance=10) for g in rpas.geometry], crs=EPSG_METROS).to_crs(EPSG_WGS84)
    rpas, b = rpas.to_crs(EPSG_WGS84), b.to_crs(EPSG_WGS84)
    return {
        "fonte": "Prefeitura do Recife (Área urbana: bairros e RPAs), simplificado a ~40 m",
        "rpas": [{"rpa": int(r.rpa), "nome": RPA_NOME[int(r.rpa)], "rotulo": [round(p.x, 4), round(p.y, 4)], "poligonos": _coords(r.geometry)}
                 for r, p in zip(rpas.itertuples(), rot)],
        "bairros": [{"bairro": r.bairro_nome, "rpa": int(r.rpa), "poligonos": _coords(r.geometry)} for r in b.itertuples()],
    }


def gerar_resumo(silver=SILVER, gold=GOLD):
    silver, gold = Path(silver), Path(gold)
    g = lambda n: pd.read_parquet(gold / f"{n}.parquet")
    v = {n: _json(silver, n) for n in ("contorno", "populacao", "territorio", "faixas", "defesa_civil", "nucleos", "cis",
                                       "descarte", "polos", "localizacao_156")}
    vg = {n: _json(gold, n) for n in ("fonte_unica", "paineis")}

    # ---- território
    cobertura = pd.read_parquet(silver / "cobertura_bairro_contorno.parquet").sort_values("area_fora_ibge_km2", ascending=False)
    perfil = g("perfil_servico_bairro")
    pond = lambda c: _r((perfil[c] * perfil.faces).sum() / perfil.faces.sum())
    comp = g("motor_componentes_h3")

    # ---- Central 156 (mesmas regras dos notebooks 12 e 25)
    o = pd.read_parquet(silver / "ocorrencia_156.parquet")
    rec = o[o.no_recorte & o.periodo_analise]
    cats = {"lixo": "Lixo e descarte", "vias": "Limpeza de vias", "drenagem": "Limpeza de drenagem"}
    med = rec.groupby("categoria").dias_ate_atender.median()
    t = o[o.no_recorte & o.mes_completo].copy()
    t["mes"] = t.data_demanda.dt.strftime("%Y-%m")
    t["rua"] = t.bairro_chave.fillna("") + "|" + t.logradouro_norm.fillna("")
    tr, te = t[t.mes <= TREINO_FIM], t[(t.mes >= TESTE[0]) & (t.mes <= TESTE[1])]
    recorrencia = 100 * te.rua.isin(set(tr.rua)).mean()

    # ---- morros, coleta, descarte, feiras, cobertura
    feat = g("motor_features_h3")
    com_via = feat.via_m >= 200
    sem_dren = (100 * feat[com_via].assign(sem=lambda x: x.drenagem_m == 0).groupby("rpa")["sem"].mean()).dropna()
    rpa_max = sem_dren.idxmax()
    desc = g("app_onde_descartar")
    eco = desc[desc.tipo == "ecoestação"]
    teste = g("motor_teste_partida")
    pct = lambda inicio: _r(teste[teste.criterio.str.startswith(inicio)].pct_chamados_2026_capturados.iloc[0])
    sil = g("silencio_bairro")
    orc = g("mercado_orcamento_zeladoria")
    ano = int(orc.ano.max())
    limp = orc[(orc.ano == ano) & orc.zeladoria.str.startswith("limpeza")]
    dias = v["polos"]["feiras_abertas_por_dia"]

    # ---- recortes que a página mostra (saídas gravadas dos notebooks 15 e 20 a 26)
    vt = _json(gold, "motor_temporal")
    vl, vdc = v["localizacao_156"], v["defesa_civil"]
    periodo = o[o.periodo_analise].data_demanda
    reinc = g("base156_reincidencia_logradouro")
    # Fig. 05.1: drenagem por RPA (pedidos localizados, % não atendido, % sem rede, % sem tubulação, itens na fila)
    dren, fila = g("painel_drenagem"), g("painel_fila_priorizada")
    por_rpa = [{"rpa": int(x.rpa), "nome": RPA_NOME[int(x.rpa)], "pedidos_localizados": _r(x.pedidos_localizados),
                "pct_nao_atendido": _r(x.pct_nao_atendido), "pct_sem_drenagem": _r(sem_dren.get(x.rpa)),
                "pct_em_hex_sem_tubulacao": _r(x.pct_em_hex_sem_tubulacao), "fila": int((fila.rpa == x.rpa).sum())}
               for x in dren.sort_values("rpa").itertuples()]
    # Fig. 04.2: teste de partida (notebook 25), mesmo km de via no topo de cada critério
    partida = []
    for inicio, rotulo in CRITERIOS_PARTIDA:
        linha = teste[teste.criterio.str.startswith(inicio)].iloc[0]
        partida.append({"criterio": rotulo, "pct": _r(linha.pct_chamados_2026_capturados), "km_via": _r(linha.km_de_via_no_topo)})
    # Fig. 06.1: regime territorial × prioridade (limiar do score no config do motor)
    cfg = RAIZ / "config" / "motor_cenarios.json"
    limiar = json.loads(cfg.read_text(encoding="utf-8")).get("limiar_fila", 50) if cfg.exists() else 50
    sc = g("motor_score_h3_semana")
    acima, zonas = sc[sc.score >= limiar], comp[comp.zona_silencio]
    grupos = {"hexagonos": comp, "acima_limiar": acima, "zonas_silencio": zonas, "fila": fila}
    regime = {"limiar": limiar, "totais": {k: int(len(d)) for k, d in grupos.items()},
              "por_regime": {rg: {k: int((d.regime == rg).sum()) for k, d in grupos.items()} for rg in ("morro", "planicie", "indefinido")}}
    # Fig. 07.2: auditoria por quartil de V0 do bairro (notebook 25) + cobertura da localização (notebook 21)
    cobq = vl["cobertura_por_quartil_v0_do_bairro"]
    quartis = [{"quartil": x.quartil_v0, "hexagonos": int(x.hexagonos), "chamados_2026": _r(x.chamados_2026),
                "no_topo_score": int(x.no_topo_score), "no_topo_historico": int(x.no_topo_historico),
                "pct_localizado": _r(cobq.get(x.quartil_v0, {}).get("pct_localizada"))}
               for x in g("motor_auditoria_quartil").itertuples()]
    import geopandas as gpd
    mapa = _mapa(gpd.read_parquet(gold / "mapa_base_bairros.parquet"))
    bairros_rpa = {x["rpa"]: sorted((b["bairro"] for b in mapa["bairros"] if b["rpa"] == x["rpa"]), key=lambda n: n.casefold())
                   for x in mapa["rpas"]}
    for x in por_rpa:
        x["bairros"] = bairros_rpa.get(x["rpa"], [])

    r = {
        "gerado_em": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "aviso": "Registros e chamados não são toneladas de lixo. Cada tema traz fonte, período e ressalvas.",
        "temas": {
            "territorio": {
                "fonte": "IBGE (Censo 2022, Malha Municipal 2025) e Prefeitura do Recife (Área urbana)", "periodo": "Censo 2022; plano de limpeza sem data na fonte",
                "fonte_tecnica": "notebooks 10 e 11",
                "bairros": int(v["populacao"]["bairros_casados"]), "populacao": int(v["populacao"]["populacao_total"]),
                "hexagonos": int(len(comp)), "populacao_sem_ligacao": int(v["populacao"]["populacao_sem_ligacao"]),
                "pct_sobreposicao": _r(v["contorno"]["pct_ibge_coberto_bairros"]),
                "beira_mar": list(cobertura.bairro_nome.head(3)),
                "plano": {"Sem galeria registrada": pond("pct_sem_galeria"), "Limpeza mensal ou nenhuma": pond("pct_limpeza_mensal_ou_sem"),
                          "Coleta manual": pond("pct_coleta_manual")},
                "rios_rua": int(v["territorio"]["rios_removidos_malha"]),
                "rpas": len(mapa["rpas"]),
                "hexagono_km2": round(float(h3.average_hexagon_area(H3_RES, unit="km^2")), 1),
            },
            "central156": {
                "fonte": "Central 156 (Emlurb), versão sem a coluna NUMERO", "periodo": f"{_mes(periodo.min())} a {_mes(periodo.max())}",
                "fonte_tecnica": "notebooks 12 e 21",
                "periodo_inicio": _mes(periodo.min()), "periodo_fim": _mes(periodo.max()),
                "total": int(len(o)), "recorte": int(len(rec)),
                "por_categoria": {k: int((rec.categoria == c).sum()) for k, c in cats.items()},
                "mediana_dias": {k: _r(med.get(c), 0) for k, c in cats.items()},
                "pct_coordenada": _r(100 * o.coord_valida.mean()), "pct_mapeados": _r(vl["recorte_pct_localizado"]),
                "pct_recorrencia": _r(recorrencia), "ruas_20_meses": int(vg["fonte_unica"]["ruas_20_de_25_meses"]),
                "ruas_10_mais": int(vg["fonte_unica"]["ruas_10_mais"]), "meses_historico": int(reinc.meses_no_periodo.iloc[0]),
                "fila_drenagem": {"abertos": int(vg["fonte_unica"]["drenagem_aberta_com_movimento_2026"]),
                                  "parados": int(vg["fonte_unica"]["drenagem_parada_2024_2025"]),
                                  "data": str(periodo.max().date())},
                # base da recorrência (Fig. 04.1): chamados de jan–mai/2026, localizados ou não
                "teste": {"inicio": TESTE[0], "fim": TESTE[1], "chamados": int(vt["demandas_recorte_teste"]),
                          "rotulo": f"{MESES_PT[int(TESTE[0][5:]) - 1]}–{MESES_PT[int(TESTE[1][5:]) - 1]}/{TESTE[1][:4]}"},
                # Fig. 09.1: como o recorte foi localizado (notebook 21)
                "localizacao": {"por_metodo_pct": {"coordenada": _r(vl["recorte_por_metodo_pct"]["coordenada"]),
                                                   "rua_bairro": _r(vl["recorte_por_metodo_pct"]["logradouro+bairro"]),
                                                   "sem_lugar": _r(vl["recorte_por_metodo_pct"]["sem localização"])},
                                "motivos_sem_lugar": [{"motivo": k, "chamados": int(n)} for k, n in vl["motivos_sem_localizacao_recorte"].items()],
                                "precisao_rua_m": _r(vl["precisao_rua_mediana_m"], 0)},
            },
            "agua": {
                "fonte": "Prefeitura do Recife (Faixas marginais) e Central 156", "periodo": "faixas: base legal de 2003 e 2008; 156: jan/2024 a jun/2026, só chamados com coordenada",
                "fonte_tecnica": "notebooks 13 e 26",
                "pct_area_faixa": _r(v["faixas"]["pct_area_bairros_em_faixa"]),
                "razoes": [{"categoria": k, "valor": _r(x, 2)} for k, x in sorted(vg["paineis"]["agua_observado_sobre_esperado"].items(), key=lambda kv: kv[1])],
            },
            "morros": {
                "fonte": "Defesa Civil do Recife (registro de atendimentos)", "periodo": "2023–2024",
                "fonte_tecnica": "notebooks 15 e 22",
                "acoes": int(v["defesa_civil"]["registros_2023_2024"]), "pct_morro": _r(v["defesa_civil"]["pct_regional_morro"]),
                "ruas_r4": int(v["defesa_civil"]["ruas_r4"]), "lona_m2": _r(v["defesa_civil"]["area_lona_m2"], 0),
                "regime": {k: int((comp.regime == k).sum()) for k in ("morro", "planicie", "indefinido")},
                "alagamento_registros": int(v["defesa_civil"]["alagamento_registros"]), "alagamento_dias": int(v["defesa_civil"]["dias_com_alagamento"]),
                # Fig. 06.2: ações por grupo (saída agregada do notebook 15). A área só das ações de lona entra quando o
                # notebook 15 for reexecutado (campo novo em validacao_defesa_civil.json).
                "por_grupo": [{"grupo": k, "acoes": int(n)} for k, n in sorted(vdc["por_grupo"].items(), key=lambda kv: -kv[1])],
                "lona_m2_so_lona": _r(vdc.get("area_so_lona_m2"), 0),
                "regime_prioridade": regime,
            },
            "coleta": {
                "fonte": "Prefeitura do Recife (setores de coleta, drenagem, esgoto), Atlas das CIS e Central 156", "periodo": "setores e redes sem vigência confirmada; CIS: 2014",
                "fonte_tecnica": "notebooks 16, 17, 22 e 26",
                "setores_regulares": int(v["nucleos"]["setores_regulares"]), "setores_seletiva": int(v["nucleos"]["setores_seletiva"]),
                "pct_sem_seletiva": _r(100 * (~comp[comp.via_m > 0].tem_seletiva.astype(bool)).mean()),
                "pct_dia_sem_coleta": _r(vg["paineis"]["plano_alternados_pct_em_dia_sem_coleta"]),
                "drenagem_km": _r(v["nucleos"]["drenagem_km"], 0), "esgoto_km": _r(v["nucleos"]["esgoto_km"], 0),
                "rpa_sem_drenagem": {"rpa": int(rpa_max), "pct": _r(sem_dren[rpa_max], 0)},
                "cis": int(v["cis"]["cis"]), "cis_populacao_2014": int(v["cis"]["populacao_estimada_2014"]), "cis_deficit": int(v["cis"]["com_deficit_coleta"]),
                "drenagem_por_rpa": por_rpa,
            },
            "descarte": {
                "fonte": "Prefeitura do Recife: Pontos de coleta, Destinação de resíduos e Ecoestações", "periodo": "listas sem data de verificação",
                "fonte_tecnica": "notebooks 14 e 24",
                "locais": int(len(desc)),
                "materiais": [{"rotulo": rot, "valor": int(desc[c].fillna(False).astype(bool).sum())} for c, rot in MATERIAIS],
                "ecoestacoes": int(len(eco)), "ecoestacoes_sem_coordenada": int(eco.lat.isna().sum()),
                "desertos": int(vg["paineis"]["desertos_de_descarte"]), "hexagonos": int(len(comp)),
            },
            "feiras": {
                "fonte": "Conviva (feiras e mercados, cadastro parcial) e LOA do Recife", "periodo": f"orçamento previsto de {ano}",
                "fonte_tecnica": "notebooks 18 e 19",
                "feiras": int(v["polos"]["feiras"]), "mercados": int(v["polos"]["mercados"]),
                "feiras_por_dia": [{"dia": d, "feiras": int(dias[d])} for d in DIAS],
                "limpeza_ano": ano, "limpeza_valor": _r(limp.valor.sum(), 0),
            },
            "orcamento": {
                "fonte": "LOA do Recife", "periodo": f"previsto para {ano}",
                "fonte_tecnica": "notebook 19",
                "ano": ano, "limpeza_valor": _r(limp.valor.sum(), 0),
                "por_morador": _r(limp.valor.sum() / v["populacao"]["populacao_total"], 2),
            },
            "cobertura": {
                "fonte": "Cruzamento WasteStack: Central 156, faces de quadra, CIS, coleta e Censo 2022", "periodo": "ajuste até ago/2025; conferência em jan–mai/2026",
                "fonte_tecnica": "notebooks 23 e 25",
                "correlacao": _r(sil[["chamados_por_mil_hab", "carencia_media"]].corr(method="spearman").iloc[0, 1], 2),
                "zonas": int(g("motor_esperado_registrado_h3").zona_silencio.sum()),
                "zonas_bairros": int(zonas.bairro_nome.nunique()), "hexagonos_urbanizados": int(comp.urbanizado_proxy.sum()),
                "teste": {"ruas": pct("ruas com mais histórico"), "score": pct("score v0 — cenário equilibrado"),
                          "historico": pct("histórico simples"), "acaso": pct("acaso")},
                "teste_partida": partida,
                "quartis": quartis,
            },
        },
        "figuras": {k: {"fonte_tecnica": f} for k, f in FIGURAS.items()},
        "pipeline": {"tabelas_gold": len(list(gold.glob("*.parquet")))},
        "mapa": mapa,
    }
    (gold / "dados_publicos_resumo.json").write_text(json.dumps(r, ensure_ascii=False, indent=1), encoding="utf-8")
    return r


def para_perfil(resumo, perfil):
    """O cidadão recebe tudo menos a referência técnica (notebooks e tabelas); o gestor recebe tudo."""
    if perfil == "gestor":
        return resumo
    copia = json.loads(json.dumps(resumo))
    for t in [*copia["temas"].values(), *copia.get("figuras", {}).values()]:
        t.pop("fonte_tecnica", None)
    return copia
