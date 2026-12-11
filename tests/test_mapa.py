"""Endpoints públicos do MVP WasteTrace (o front atual, web/).

O WasteTrace (mapa interativo) consome /api/mapa/base para desenhar bairros e faixas marginais e
/api/mapa/focos para carregar os chamados do 156 já classificados e agrupados no servidor (ver
test_focos_156.py), mantendo o envio manual de CSV como opção secundária no navegador. Aqui conferimos
as rotas públicas que o front usa e as camadas servidas pela API, além do catálogo e do estado de saúde.
"""
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(RAIZ / "src"))
from wastestack import motor  # noqa: E402

from app import regras  # noqa: E402


def _colecao(obj):
    return isinstance(obj, dict) and obj.get("type") == "FeatureCollection" and isinstance(obj.get("features"), list)


def test_saude_e_publica_e_conta_hexagonos(api):
    r = api.get("/api/saude")
    assert r.status_code == 200
    d = r.json()
    assert d["ok"] is True and d["demonstracao_local"] is True
    assert d["hexagonos"] > 0 and isinstance(d["eventos"], int)


def test_mapa_base_publico_com_camadas_territoriais(api):
    """Camadas que o WasteTrace desenha por baixo dos focos: bairros, faixas marginais e vias, sem login."""
    r = api.get("/api/mapa/base")
    assert r.status_code == 200
    d = r.json()
    assert {"bairros", "faixas", "vias", "fontes"} <= set(d)
    for camada in ("bairros", "faixas", "vias"):
        assert _colecao(d[camada]), camada
        assert d[camada]["features"], f"{camada} sem feições"
    # os bairros trazem nome e código; as faixas trazem nome e classe (o front usa esses rótulos)
    props_bairro = d["bairros"]["features"][0]["properties"]
    assert {"bairro_codigo", "bairro_nome", "rpa"} <= set(props_bairro)
    props_faixa = d["faixas"]["features"][0]["properties"]
    assert {"nome", "classe"} <= set(props_faixa)
    assert isinstance(d["fontes"], str) and d["fontes"]


def test_catalogo_publico_reflete_as_regras(api):
    r = api.get("/api/catalogo")
    assert r.status_code == 200
    d = r.json()
    assert d["categorias"] == regras.CATEGORIAS
    assert d["volumes"] == regras.VOLUMES
    assert d["estados"] == regras.ROTULO_ESTADO
    assert d["respostas"] == regras.RESPOSTAS
    assert d["acoes_gestor"] == regras.ACOES_GESTOR
    assert d["regras_pontos"] == regras.REGRAS_PONTOS
    # avisos de que categorias/volumes são provisórios e o envio de foto está desativado
    assert d["provisorio"] and "desativado" in d["foto"].lower()


def test_mapa_risco_pede_login_e_esconde_o_score_do_cidadao(api):
    """Sem login, 401. O cidadão recebe só o nível; o gestor recebe score, motivos e bairro."""
    assert api.get("/api/mapa/risco").status_code == 401
    ana, gestor = api.entrar("cid-ana"), api.entrar("gestor-1", "4321")
    hc = api.get("/api/mapa/risco", headers=ana).json()
    assert hc["cenario"] in motor.carregar_config()["cenarios"]
    item = hc["hexagonos"][0]
    assert set(item) == {"h3", "nivel", "contorno"}
    assert item["nivel"] in ("baixo", "médio", "alto", "crítico")
    assert isinstance(item["contorno"], list) and len(item["contorno"]) >= 3  # anel do hexágono (lat/lon)
    hg = api.get("/api/mapa/risco", headers=gestor).json()["hexagonos"][0]
    assert {"score", "regime", "motivos", "bairro"} <= set(hg)


def test_rotas_do_front_servem_o_mesmo_app(api):
    """/, /wastetrace, /entrar e /destino servem o mesmo index.html (ou 503 sem o build)."""
    inicio = api.get("/")
    assert inicio.status_code in (200, 503)
    for url in ("/wastetrace", "/entrar", "/destino"):
        r = api.get(url)
        assert r.status_code == inicio.status_code
        assert r.content == inicio.content
    if inicio.status_code == 200:
        assert inicio.headers.get("cache-control") == "no-cache"
        assert '<div id="root">' in inicio.text  # o front monta o React em #root
