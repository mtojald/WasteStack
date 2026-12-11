"""Página 2 ("Para onde vai o lixo do Recife e o que outras cidades fazem").

Confere três coisas:
1. os números do pipeline no resumo (notebook 29) batem com uma conta independente feita aqui na Silver;
2. o perfil cidadão não recebe nada marcado `so_gestor`, e o gestor recebe;
3. a página não carrega nada da internet e as fontes externas estão completas (toda linha cita uma fonte com URL e data).
"""
import csv
import json
from pathlib import Path

import pandas as pd
import pytest

RAIZ = Path(__file__).resolve().parents[1]
SILVER, GOLD = RAIZ / "data" / "silver", RAIZ / "data" / "gold"
CONTEXTO = RAIZ / "data" / "bronze" / "contexto_externo" / "2026-11-18"

# Só a Gold é versionada; os cruzamentos com a fonte Silver são pulados quando ela não está montada.
TEM_SILVER = (SILVER / "populacao_bairro.parquet").exists()
so_com_silver = pytest.mark.skipif(not TEM_SILVER, reason="Silver não montada (rode o pipeline); só a Gold vem versionada")


def _tem_chave(obj, chave):
    if isinstance(obj, dict):
        return chave in obj or any(_tem_chave(v, chave) for v in obj.values())
    if isinstance(obj, list):
        return any(_tem_chave(v, chave) for v in obj)
    return False


def test_api_separa_perfis(api):
    cid = api.get("/api/pagina-destino?perfil=cidadao")
    ges = api.get("/api/pagina-destino?perfil=gestor", headers=api.gestor())
    assert cid.status_code == 200 and ges.status_code == 200
    assert not _tem_chave(cid.json(), "so_gestor")
    assert _tem_chave(ges.json(), "so_gestor")
    assert "entulho_10k" not in json.dumps(cid.json()["mapa"])


@so_com_silver
def test_bairros_sem_ponto_conferem_com_a_silver(api):
    r = api.get("/api/pagina-destino?perfil=gestor", headers=api.gestor()).json()["longe"]
    pop = pd.read_parquet(SILVER / "populacao_bairro.parquet")
    pontos = pd.read_parquet(SILVER / "ponto_descarte.parquet", columns=["bairro_codigo", "bairro_fonte"])
    sem_coordenada = pontos[pontos.bairro_codigo.isna()]
    com_ponto = set(pontos.bairro_codigo.dropna()) | set(pop.loc[pop.bairro_nome.isin(sem_coordenada.bairro_fonte), "bairro_codigo"])
    sem = pop[~pop.bairro_codigo.isin(com_ponto)]
    assert r["bairros_sem_ponto"] == len(sem)
    assert r["populacao_sem_ponto"] == int(sem.populacao.sum())
    assert r["pct_populacao_sem_ponto"] == round(100 * sem.populacao.sum() / pop.populacao.sum(), 1)
    assert [x["bairro"] for x in r["lista_sem_ponto"]] == sem.sort_values("populacao", ascending=False).bairro_nome.tolist()


@so_com_silver
def test_pedidos_do_156_conferem_com_a_silver(api):
    r = api.get("/api/pagina-destino?perfil=cidadao").json()["leitura_156"]
    o = pd.read_parquet(SILVER / "ocorrencia_156.parquet", columns=["servico_descricao", "data_demanda"])
    o = o[(o.data_demanda >= "2024-01-01") & (o.data_demanda < "2026-06-01")]
    s = o.servico_descricao.str.strip()
    for c in r["categorias"]:
        assert c["pedidos"] == int(s.isin(c["servicos_156"]).sum()), c["rotulo"]
    assert all(-1 <= c["r"] <= 1 for c in r["correlacoes"])


@so_com_silver
def test_mapa_tem_todos_os_bairros(api):
    m = api.get("/api/pagina-destino?perfil=cidadao").json()["mapa"]
    assert len(m["bairros"]) == len(pd.read_parquet(SILVER / "populacao_bairro.parquet"))
    assert all(b["d"].startswith("M") for b in m["bairros"])
    assert len(m["pontos"]) == int(pd.read_parquet(SILVER / "ponto_descarte.parquet", columns=["bairro_codigo"]).bairro_codigo.notna().sum())


def test_fontes_externas_completas():
    ler = lambda n: list(csv.DictReader(open(CONTEXTO / f"{n}.csv", encoding="utf-8", newline=""), delimiter=";"))
    fontes = {f["id"]: f for f in ler("fontes")}
    assert all(f["url"].startswith("https://") and f["acessado_em"] for f in fontes.values())
    for nome in ("destino_por_tipo", "programas", "pontos_externos", "iniciativas", "cidades"):
        for linha in ler(nome):
            ids = [x for x in linha["fontes"].split("|") if x]
            assert ids and all(i in fontes for i in ids), (nome, linha)
    for f in ler("fatos"):
        float(f["valor"])
        assert f["fonte"] in fontes and f["referencia"]


def test_locais_publicos_por_material(api):
    pagina = api.get("/api/pagina-destino").json()
    pontos = pd.read_parquet(GOLD / "app_onde_descartar.parquet")
    publicos = pontos[pontos.uso == "publico"]
    assert {p["id"] for p in pagina["locais"]} == set(publicos.ponto_id)
    assert {p["id"] for p in pagina["locais"] if "Entulho" in p["materiais"]} == set(publicos[publicos.entulho].ponto_id)


def test_pagina_servida(api):
    """As rotas públicas servem o mesmo aplicativo React (ou 503 enquanto o front não foi montado)."""
    inicio = api.get("/")
    assert inicio.status_code in (200, 503)
    for url in ("/destino", "/wastetrace", "/entrar"):
        pagina = api.get(url)
        assert pagina.status_code == inicio.status_code
        assert pagina.content == inicio.content
        if pagina.status_code == 200:
            assert pagina.headers["cache-control"] == "no-cache"
