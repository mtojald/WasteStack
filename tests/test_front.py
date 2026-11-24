"""Front "Recife em Dados" (pasta web/): a página é montada só com a API, e a API confere com o pipeline.

1. /api/dados-publicos entrega tudo o que o front desenha (números, recortes por RPA, regime, quartil,
   critérios do teste de partida, grupos da Defesa Civil, localização do 156 e contornos do mapa), e cada
   recorte bate com a tabela Gold ou a validação de onde saiu.
2. O código do front (web/src) não tem número de dado escrito à mão.
3. Os poucos textos fixos de interpretação continuam verdadeiros com os dados atuais (se não, o teste avisa).
4. O FastAPI serve o front montado (web/dist), sem CDN nem fontes externas.
"""
import json
import re
from pathlib import Path

import pandas as pd
import pytest

RAIZ = Path(__file__).resolve().parents[1]
GOLD, SILVER = RAIZ / "data" / "gold", RAIZ / "data" / "silver"
WEB = RAIZ / "web"


def _gold(nome):
    return pd.read_parquet(GOLD / f"{nome}.parquet")


def _json(pasta, nome):
    return json.loads((pasta / f"{nome}.json").read_text(encoding="utf-8"))


def br(n, casas=0):
    s = f"{n:,.{casas}f}"
    return s.replace(",", "X").replace(".", ",").replace("X", ".")


@pytest.fixture()
def dados(api):
    r = api.get("/api/dados-publicos?perfil=gestor", headers=api.gestor())
    assert r.status_code == 200, r.text
    return r.json()


def test_api_entrega_os_recortes_da_pagina_iguais_ao_pipeline(dados):
    t = dados["temas"]
    # Fig. 05.1: drenagem por RPA (notebooks 22, 25 e 26)
    dren, feat, fila = _gold("painel_drenagem"), _gold("motor_features_h3"), _gold("painel_fila_priorizada")
    urb = feat[feat.via_m >= 200]
    sem = 100 * urb.assign(s=urb.drenagem_m == 0).groupby("rpa").s.mean()
    por_rpa = {x["rpa"]: x for x in t["coleta"]["drenagem_por_rpa"]}
    assert len(por_rpa) == 6
    for r in dren.itertuples():
        x = por_rpa[int(r.rpa)]
        assert x["pedidos_localizados"] == round(r.pedidos_localizados, 1)
        assert x["pct_nao_atendido"] == round(r.pct_nao_atendido, 1)
        assert x["pct_sem_drenagem"] == round(sem[r.rpa], 1)
        assert x["pct_em_hex_sem_tubulacao"] == round(r.pct_em_hex_sem_tubulacao, 1)
        assert x["fila"] == int((fila.rpa == r.rpa).sum())
    assert sum(len(x["bairros"]) for x in por_rpa.values()) == t["territorio"]["bairros"]
    # Fig. 04.2: teste de partida (notebook 25)
    teste = _gold("motor_teste_partida")
    for p in t["cobertura"]["teste_partida"]:
        assert p["pct"] in set(teste.pct_chamados_2026_capturados.round(1)), p
    # Fig. 06.1: regime × prioridade
    reg = t["morros"]["regime_prioridade"]
    comp, sc = _gold("motor_componentes_h3"), _gold("motor_score_h3_semana")
    assert reg["totais"] == {"hexagonos": len(comp), "acima_limiar": int((sc.score >= reg["limiar"]).sum()),
                             "zonas_silencio": int(comp.zona_silencio.sum()), "fila": len(fila)}
    assert reg["por_regime"]["morro"]["hexagonos"] == int((comp.regime == "morro").sum())
    # Fig. 07.2: quartis de V0 (notebooks 21 e 25)
    q = _gold("motor_auditoria_quartil")
    assert [x["hexagonos"] for x in t["cobertura"]["quartis"]] == q.hexagonos.tolist()
    assert [x["no_topo_score"] for x in t["cobertura"]["quartis"]] == q.no_topo_score.tolist()
    # Fig. 06.2 e 09.1: Defesa Civil por grupo e localização do 156 (validações gravadas)
    vdc, vl = _json(SILVER, "validacao_defesa_civil"), _json(SILVER, "validacao_localizacao_156")
    assert {g["grupo"]: g["acoes"] for g in t["morros"]["por_grupo"]} == vdc["por_grupo"]
    assert t["central156"]["localizacao"]["por_metodo_pct"]["coordenada"] == vl["recorte_por_metodo_pct"]["coordenada"]
    assert t["central156"]["teste"]["chamados"] == _json(GOLD, "validacao_motor_temporal")["demandas_recorte_teste"]
    # Fig. 02.1: orçamento (notebook 19)
    assert t["orcamento"]["limpeza_valor"] == t["feiras"]["limpeza_valor"]
    assert t["orcamento"]["por_morador"] == round(t["orcamento"]["limpeza_valor"] / t["territorio"]["populacao"], 2)
    # Mapa: contornos simplificados das RPAs e dos bairros (WGS84)
    mapa = dados["mapa"]
    assert len(mapa["rpas"]) == 6 and len(mapa["bairros"]) == t["territorio"]["bairros"]
    lon, lat = mapa["rpas"][0]["poligonos"][0][0][0]
    assert -35.1 < lon < -34.8 and -8.2 < lat < -7.9


def test_cidadao_nao_recebe_referencia_tecnica(api):
    cid = api.get("/api/dados-publicos").json()
    ges = api.get("/api/dados-publicos?perfil=gestor", headers=api.gestor()).json()
    assert all("fonte_tecnica" in f for f in ges["figuras"].values())
    assert not any("fonte_tecnica" in f for f in cid["figuras"].values())
    assert not any("fonte_tecnica" in t for t in cid["temas"].values())


def test_textos_fixos_do_front_continuam_verdadeiros(dados):
    """Frases de interpretação que o front não calcula; se os dados mudarem de sentido, revise o texto do bloco."""
    t = dados["temas"]
    c = t["central156"]
    # 03: "Drenagem: menos chamados, a maior espera e a fila mais travada."
    assert min(c["por_categoria"], key=c["por_categoria"].get) == "drenagem"
    assert max(c["mediana_dias"], key=c["mediana_dias"].get) == "drenagem"
    # 04: "o histórico de chamados é hoje o melhor guia. O modelo de prioridade ainda não o supera."
    teste = t["cobertura"]["teste"]
    assert teste["ruas"] > teste["score"] and teste["historico"] > teste["score"]
    # 06: "O morro concentra a prioridade e a presença da Defesa Civil."
    reg = t["morros"]["regime_prioridade"]
    parte = {k: v["acima_limiar"] / reg["totais"]["acima_limiar"] for k, v in reg["por_regime"].items()}
    assert max(parte, key=parte.get) == "morro" and t["morros"]["pct_morro"] > 50
    # 07: "Quem mais precisa é quem mais reclama? Não."
    assert abs(t["cobertura"]["correlacao"]) < 0.3
    # 06.2: o alagamento é o grupo destacado (o menor da cauda)
    assert min(g["acoes"] for g in t["morros"]["por_grupo"]) == t["morros"]["alagamento_registros"]


def _valores(no, caminho=""):
    """Todos os números do resumo (menos os contornos do mapa)."""
    if isinstance(no, dict):
        for k, v in no.items():
            if k != "mapa":
                yield from _valores(v, f"{caminho}.{k}")
    elif isinstance(no, list):
        for i, v in enumerate(no):
            yield from _valores(v, f"{caminho}[{i}]")
    elif isinstance(no, (int, float)) and not isinstance(no, bool):
        yield caminho, no


def test_front_sem_numero_de_dado_escrito_a_mao(dados):
    """Nenhum número do resumo aparece no código do front (web/src): tudo chega pela API."""
    codigo = "\n".join(p.read_text(encoding="utf-8") for p in (WEB / "src").rglob("*") if p.suffix in (".js", ".jsx"))
    proibidos = set()
    for _, v in _valores(dados):
        if isinstance(v, float) and not v.is_integer():
            proibidos.add(br(v, 1))                      # 93,4 · 309,3 (formato da página)
            if abs(v) >= 10:
                proibidos.add(str(v))                    # 1733.1 (como estava no protótipo)
        elif abs(v) >= 1000:
            proibidos |= {br(v), str(int(v))}            # 61.790 · 61790
    proibidos |= {"309,3", "309330000", "208", "91 dias", "12.849"}
    achados = sorted(x for x in proibidos if re.search(rf"(?<![\w.,]){re.escape(x)}(?![\w,]|\.\d)", codigo))
    assert not achados, f"número de dado escrito no front (deve vir da API): {achados}"


def test_front_le_so_a_api_do_projeto():
    api_js = (WEB / "src" / "api.js").read_text(encoding="utf-8")
    assert "/api/dados-publicos" in api_js
    codigo = "\n".join(p.read_text(encoding="utf-8") for p in (WEB / "src").rglob("*") if p.suffix in (".js", ".jsx", ".css"))
    assert "fetch(" in api_js and codigo.count("fetch(") == 1, "só api.js busca dados"
    assert not re.search(r"https?://(?!www\.w3\.org)", codigo), "o front não acessa endereços externos"


def test_fastapi_serve_o_front_montado(api):
    dist = WEB / "dist"
    if not (dist / "index.html").exists():
        pytest.skip("front ainda não montado (rode npm run build na pasta web/)")
    r = api.get("/")
    assert r.status_code == 200 and '<div id="raiz">' in r.text and r.headers.get("cache-control") == "no-cache"
    for arq in re.findall(r'(?:src|href)="(/assets/[^"]+)"', r.text):
        assert api.get(arq).status_code == 200, arq
    montado = "\n".join(p.read_text(encoding="utf-8", errors="ignore") for p in (dist / "assets").glob("*.[jc]s*"))
    assert "fonts.googleapis" not in montado and "unpkg.com" not in montado
