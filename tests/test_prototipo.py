"""Protótipos do Claude Design (histórico): servidos localmente e com números iguais aos do pipeline.

Desde 23/11/2026 a página do produto é o front da pasta web/, que pede os dados à API (ver test_front.py).
Os protótipos continuam em /recife/ como referência visual, com os números escritos no próprio HTML:
index.html (v5, "Caderno cívico"), v2.html (painel único de 12/11) e v1.html (abas). Este teste formata os
valores do pipeline e exige que cada um apareça no protótipo. Se os dados mudarem, o protótipo fica para trás
de propósito (é histórico): aí estes testes podem ser aposentados, porque o front novo já se atualiza sozinho.
"""
import json
import re
from pathlib import Path

import pandas as pd

RAIZ = Path(__file__).resolve().parents[1]
RECIFE = RAIZ / "app" / "static" / "recife"
GOLD, SILVER = RAIZ / "data" / "gold", RAIZ / "data" / "silver"


def br(n, casas=0):
    """Número no formato brasileiro (1.488.920; 93,4)."""
    s = f"{n:,.{casas}f}"
    return s.replace(",", "X").replace(".", ",").replace("X", ".")


def esperados_v2(t):
    c, m, co, d, f, cb = (t[k] for k in ("central156", "morros", "coleta", "descarte", "feiras", "cobertura"))
    terr = t["territorio"]
    fila = c["fila_drenagem"]
    mat = {x["rotulo"]: x["valor"] for x in d["materiais"]}
    return [
        f"{terr['bairros']} bairros", f"{br(terr['populacao'])} moradores", f"{br(terr['hexagonos'])} hexágonos",
        br(c["recorte"]), br(c["total"]), f"{br(100 * c['recorte'] / c['total'], 1)}%", f"{br(c['pct_recorrencia'], 1)}%",
        br(fila["abertos"] + fila["parados"]), br(fila["abertos"]), br(fila["parados"]),
        f"R$ {br(f['limpeza_valor'] / 1e6, 1)} mi", f"R$ {br(f['limpeza_valor'] / 1e8, 1)} mi",
        br(c["por_categoria"]["lixo"]), br(c["por_categoria"]["vias"]), br(c["por_categoria"]["drenagem"]),
        f"{c['mediana_dias']['lixo']:.0f} dias", f"{c['mediana_dias']['vias']:.0f} dias", f"{c['mediana_dias']['drenagem']:.0f} dias",
        f"{round(c['mediana_dias']['drenagem'] / c['mediana_dias']['lixo'])}×", f"{c['ruas_20_meses']} ruas",
        f"{terr['plano']['Sem galeria registrada']:.0f}%", f"RPA {co['rpa_sem_drenagem']['rpa']}", f"{co['rpa_sem_drenagem']['pct']:.0f}%",
        f"{br(co['pct_dia_sem_coleta'], 1)}%", f"{br(co['pct_sem_seletiva'], 1)}%", f"{co['cis_deficit']} / {co['cis']}",
        f"{terr['plano']['Limpeza mensal ou nenhuma']:.0f}%", str(d["desertos"]),
        f"{m['pct_morro']:.0f}%", f"{round(m['acoes'] / 1000)} mil", str(m["ruas_r4"]), f"{br(m['lona_m2'] / 1e6, 1)} mi m²",
        f"{mat['Recicláveis']} locais", str(mat["Entulho"]), str(mat["Pilhas"]), str(mat["Lâmpadas"]), str(mat["Medicamentos"]),
        f"De {d['locais']} locais", f"{br(cb['teste']['ruas'], 1)}%", f"{br(cb['teste']['score'], 1)}%", br(cb["correlacao"], 2),
        f"{cb['zonas']} áreas", f"{m['alagamento_registros']} vezes, em {m['alagamento_dias']} dias",
        f"{d['ecoestacoes_sem_coordenada']} das {d['ecoestacoes']}",
    ]


def texto(arq):
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", (RECIFE / arq).read_text(encoding="utf-8")))


def test_numeros_do_prototipo_conferem_com_o_pipeline(api):
    t = api.get("/api/dados-publicos?perfil=gestor", headers=api.gestor()).json()["temas"]
    pagina = texto("v2.html")
    faltando = [e for e in esperados_v2(t) if e not in pagina]
    assert not faltando, f"números do design diferentes dos dados (atualize o protótipo): {faltando}"


def _gold(nome):
    return pd.read_parquet(GOLD / f"{nome}.parquet")


def _json(pasta, nome):
    return json.loads((pasta / f"{nome}.json").read_text(encoding="utf-8"))


def esperados_v5(t):
    """Trechos do v5: textos visíveis e as listas de valores do script do design (formatadas como lá)."""
    c, m, co, d, f, cb, terr = (t[k] for k in ("central156", "morros", "coleta", "descarte", "feiras", "cobertura", "territorio"))
    fila, cat, med = c["fila_drenagem"], c["por_categoria"], c["mediana_dias"]
    vu, vl, vdc = _json(GOLD, "validacao_fonte_unica"), _json(SILVER, "validacao_localizacao_156"), _json(SILVER, "validacao_defesa_civil")
    # a data "Dados gerados em" do protótipo ficou congelada em 12/11/2026 (histórico); o front novo mostra a data do resumo
    e = [
        f"recebeu {br(c['recorte'])} chamados", f"{terr['bairros']} bairros",
        f"{br(terr['populacao'])} moradores", f"{br(terr['hexagonos'])} hexágonos", f"{br(c['total'])} demandas no 156",
        f"a drenagem espera {med['drenagem']:.0f} dias", f"{round(med['drenagem'] / med['lixo'])}× o lixo",
        f"havia {br(fila['abertos'] + fila['parados'])} pedidos", f"{br(fila['parados'])} ({round(100 * fila['parados'] / (fila['abertos'] + fila['parados']))}%)",
        f"{br(c['pct_recorrencia'], 1)}%", f"{c['ruas_20_meses']} ruas com chamado em 20+", f"{br(vu['ruas_10_mais'])}",
        f"{co['rpa_sem_drenagem']['pct']:.0f}%", f"R$ {br(f['limpeza_valor'] / 1e6, 1)} mi",
        f"R$ {br(f['limpeza_valor'])}", f"÷ {br(terr['populacao'])}",
        f"≈ R$ {br(f['limpeza_valor'] / terr['populacao'])} por morador",
        f"const orcamentoLimpeza2024 = {int(f['limpeza_valor'])};",
        *[f"{pct}% de eficiência ≈ R$ {br(f['limpeza_valor'] * pct / 1e8, 1)} mi" for pct in (1, 5, 10)],
        f"n: '{br(fila['parados'])}', t: 'pedidos de drenagem",
        f"n: '{br(c['pct_recorrencia'], 1)}%', t: 'dos chamados",
        f"n: '{br(terr['plano']['Sem galeria registrada'], 1)}%', t: 'das faces de quadra",
        f"n: '{br(co['pct_sem_seletiva'], 1)}%', t: 'dos hexágonos",
        f"{round(100 * cat['drenagem'] / c['recorte'])}% dos chamados, {med['drenagem']:.0f} dias de espera",
        br(cat["lixo"]), br(cat["vias"]), br(cat["drenagem"]),
        f"Lixo {br(100 * cat['lixo'] / c['recorte'], 1)}%", f"Vias {br(100 * cat['vias'] / c['recorte'], 1)}%",
        f"Drenagem {br(100 * cat['drenagem'] / c['recorte'], 1)}%", br(fila["abertos"]),
        f"{br(c['pct_mapeados'], 1)}% do recorte tem lugar", f"{terr['rios_rua']} “ruas”", f"{br(terr['pct_sobreposicao'], 1)}% da área",
        f"alagamento só {m['alagamento_registros']} vezes, em {m['alagamento_dias']} dias",
        f"Regionais de morro {br(m['pct_morro'], 1)}%", f"{round(m['acoes'] / 1000)} mil ações", f"{br(t['agua']['pct_area_faixa'], 0)}%",
        f"{cb['zonas']} zonas de silêncio", br(cb["correlacao"], 2), f"São {d['locais']} locais", f"{br(co['drenagem_km'])} km",
        f"{br(co['esgoto_km'])} km", str(co["setores_regulares"]), str(co["setores_seletiva"]),
        f"{d['ecoestacoes_sem_coordenada']} das {d['ecoestacoes']} ecoestações", f"{f['feiras']} feiras, {f['mercados']} mercados",
        f"~{round(vl['precisao_rua_mediana_m'])} m",
        f"i < {d['ecoestacoes'] - d['ecoestacoes_sem_coordenada']}",
        f"length: {d['ecoestacoes']}", f"i < {round(c['pct_recorrencia'])}",
        f"['Sem galeria registrada', {terr['plano']['Sem galeria registrada']}, '{br(terr['plano']['Sem galeria registrada'], 1)}%']",
        f"['Limpeza mensal ou nenhuma', {terr['plano']['Limpeza mensal ou nenhuma']}, '{br(terr['plano']['Limpeza mensal ou nenhuma'], 1)}%']",
        f"['Coleta manual', {terr['plano']['Coleta manual']}, '{br(terr['plano']['Coleta manual'], 1)}%']",
        f"{co['pct_dia_sem_coleta']}, '{br(co['pct_dia_sem_coleta'], 1)}%'", f"{co['pct_sem_seletiva']}, '{br(co['pct_sem_seletiva'], 1)}%'",
        f"'{d['desertos']} de {br(d['hexagonos'])}'", f"'{co['cis_deficit']} de {co['cis']}'",
        f"{round(100 * d['desertos'] / d['hexagonos'], 1)}, '{d['desertos']}", f"{round(100 * co['cis_deficit'] / co['cis'], 1)}, '{co['cis_deficit']}",
    ]
    e += [f"['{r['rotulo']}', {r['valor']}]" for r in d["materiais"]] + [f"v / {d['locais']} * 100"]
    e += [f"['{r['categoria']}', {r['valor']}]" for r in t["agua"]["razoes"]]
    rot = {"social": "Social", "monitoramento": "Monitoramento", "vistoria": "Vistoria", "lona": "Lona", "zeladoria": "Zeladoria",
           "outro": "Outro", "deslizamento": "Deslizamento", "alagamento": "Alagamento"}
    e += [f"['{rot[k]}', {v}]" for k, v in vdc["por_grupo"].items()]
    motivos = vl["motivos_sem_localizacao_recorte"]
    e += [br(v) for v in motivos.values()] + [f"Coordenada {br(vl['recorte_por_metodo_pct']['coordenada'], 1)}%",
                                              f"Rua + bairro {br(vl['recorte_por_metodo_pct']['logradouro+bairro'], 1)}%",
                                              f"Sem lugar {br(vl['recorte_por_metodo_pct']['sem localização'], 1)}%"]
    return e


def esperados_v5_tabelas():
    """Recortes por RPA, regime, quartil e teste de partida: saídas gravadas dos notebooks 22, 23, 25 e 26."""
    e = []
    dren, feat, fila = _gold("painel_drenagem"), _gold("motor_features_h3"), _gold("painel_fila_priorizada")
    urb = feat[feat.via_m >= 200]
    sem = (100 * urb.assign(s=urb.drenagem_m == 0).groupby("rpa").s.mean())
    for _, r in dren.sort_values("rpa").iterrows():
        k = int(r.rpa)
        e.append(f"[{k}, {r.pedidos_localizados:.1f}, {r.pct_nao_atendido:.1f}, {sem[r.rpa]:.1f}, {r.pct_em_hex_sem_tubulacao:.1f}, {int((fila.rpa == r.rpa).sum())}]")
    teste = _gold("motor_teste_partida").set_index("criterio").pct_chamados_2026_capturados
    for rot, crit in [("Ruas com mais histórico", "ruas com mais histórico (todas as demandas, localizadas ou não)"),
                      ("Histórico simples (hexágono)", "histórico simples (total de chamados 2024–ago/2025)"),
                      ("Score v0 · mais demanda", "score v0 — cenário mais_demanda"), ("Score v0 · equilibrado", "score v0 — cenário equilibrado"),
                      ("Score v0 · mais risco", "score v0 — cenário mais_risco")]:
        e.append(f"['{rot}', {teste[crit]:.1f}")
    km = _gold("motor_teste_partida").km_de_via_no_topo.dropna()
    km = km[_gold("motor_teste_partida").criterio.isin([c for c in teste.index if not c.startswith(("acaso", "score v0 (equilibrado) com"))])]
    e.append(f"com {round(km.min())} a {round(km.max())} km de via")
    sc, comp = _gold("motor_score_h3_semana"), _gold("motor_componentes_h3")
    acima = sc[sc.score >= 50]
    e.append(f"[{len(comp)}, {len(acima)}, {int(comp.zona_silencio.sum())}, {len(fila)}]")
    for rot, k in [("Morro", "morro"), ("Planície", "planicie"), ("Indefinido", "indefinido")]:
        e.append(f"['{rot}', [{(comp.regime == k).sum()}, {(acima.regime == k).sum()}, {(comp[comp.zona_silencio].regime == k).sum()}, {(fila.regime == k).sum()}]]")
    z = comp[comp.zona_silencio]
    e.append(f"entre {br(int(comp.urbanizado_proxy.sum()))} hexágonos urbanizados, em {z.bairro_nome.nunique()} bairros")
    q = _gold("motor_auditoria_quartil")
    loc = _json(SILVER, "validacao_localizacao_156")["cobertura_por_quartil_v0_do_bairro"]
    for (_, r), rot, chave in zip(q.iterrows(), ["Q1 · menor V0", "Q2", "Q3", "Q4 · maior V0"], loc):
        e.append(f"['{rot}', {r.hexagonos}, {r.chamados_2026:.1f}, {r.no_topo_score}, {r.no_topo_historico}, {loc[chave]['pct_localizada']}]")
    return e


def test_v5_numeros_conferem_com_o_pipeline(api):
    t = api.get("/api/dados-publicos?perfil=gestor", headers=api.gestor()).json()["temas"]
    pagina = texto("index.html") + (RECIFE / "index.html").read_text(encoding="utf-8")  # texto visível + script do design
    faltando = [e for e in esperados_v5(t) + esperados_v5_tabelas() if e not in pagina]
    assert not faltando, f"números do v5 diferentes dos dados (atualize o protótipo): {faltando}"


def test_v5_base_da_recorrencia_e_area_de_lona():
    """Base do waffle (93,4%) e as duas medidas de área citadas no apêndice."""
    o = pd.read_parquet(SILVER / "ocorrencia_156.parquet")
    t = o[o.no_recorte & o.mes_completo].copy()
    mes = t.data_demanda.dt.strftime("%Y-%m")
    teste = t[(mes >= "2026-01") & (mes <= "2026-05")]
    pagina = texto("index.html")
    assert f"1% de {br(len(teste))} chamados" in pagina
    assert f"{br(_json(SILVER, 'validacao_defesa_civil')['area_lona_m2'] / 1e6, 2)} mi m²" in pagina


def test_versao_com_abas_tambem_confere(api):
    t = api.get("/api/dados-publicos?perfil=gestor", headers=api.gestor()).json()["temas"]
    pagina = texto("v1.html")
    c, terr = t["central156"], t["territorio"]
    for e in [br(terr["populacao"]), br(terr["hexagonos"]), f"{br(terr['pct_sobreposicao'], 1)}%", f"{terr['rios_rua']} “ruas”",
              br(c["total"]), br(c["recorte"]), f"{br(c['pct_mapeados'], 1)}%", f"{br(c['pct_recorrencia'], 1)}%",
              f"{br(t['agua']['pct_area_faixa'], 0)}%", f"{br(t['coleta']['drenagem_km'])} km", f"{br(t['coleta']['esgoto_km'])} km",
              str(t["feiras"]["feiras"]), str(t["feiras"]["mercados"])]:
        assert e in pagina, e


def test_prototipo_servido_e_sem_dependencia_externa(api):
    r = api.get("/", follow_redirects=False)
    if (RAIZ / "web" / "dist" / "index.html").exists():
        assert r.status_code == 200 and '<div id="raiz">' in r.text   # a raiz é o front novo (test_front.py)
    else:
        assert r.status_code == 503  # o painel público exige o front montado
    assert api.get("/recife/").headers.get("cache-control") == "no-cache"  # sem design antigo guardado no navegador
    assert "Recife em Dados" in api.get("/recife/").text
    assert api.get("/recife/v1.html").status_code == 200 and api.get("/recife/v2.html").status_code == 200
    for arq in ("fontes-caderno-civico/newsreader-latin-var-normal.woff2", "fontes-caderno-civico/public-sans-latin-var-normal.woff2",
                "fontes-caderno-civico/ibm-plex-mono-latin-400-normal.woff2", "support.js", "vendor/react.production.min.js", "vendor/react-dom.production.min.js",
                "_ds/organic-54d87b73-db22-44c3-860e-abe238760f8a/styles.css",
                "_ds/organic-54d87b73-db22-44c3-860e-abe238760f8a/fontes/caprasimo-latin-400-normal.woff2"):
        assert api.get(f"/recife/{arq}").status_code == 200, arq
    for arq in ("index.html", "v2.html", "v1.html"):
        h = (RECIFE / arq).read_text(encoding="utf-8")
        assert "fonts.googleapis" not in h and "window.__resources" in h
    v5 = (RECIFE / "index.html").read_text(encoding="utf-8")
    for url in re.findall(r'url\("([^"]+)"\)', v5):
        assert (RECIFE / url).is_file(), url
    css = next(RECIFE.glob("_ds/*/styles.css")).read_text(encoding="utf-8")
    assert "googleapis" not in css and "@font-face" in css


def test_resumo_por_perfil_sem_dados_pessoais(api):
    cid = api.get("/api/dados-publicos").json()
    ges = api.get("/api/dados-publicos?perfil=gestor", headers=api.gestor()).json()
    assert all("fonte_tecnica" not in t for t in cid["temas"].values())
    assert all("fonte_tecnica" in t for t in ges["temas"].values())
    assert all(t["fonte"] and t["periodo"] for t in cid["temas"].values())
    # só agregados: nenhuma rua do 156 aparece no resumo
    reinc = api.servidor.pd.read_parquet(api.servidor.GOLD / "base156_reincidencia_logradouro.parquet")
    texto_resumo = str(cid).lower()
    assert not any(r.lower() in texto_resumo for r in reinc.logradouro_norm.head(300) if len(r) > 12)
