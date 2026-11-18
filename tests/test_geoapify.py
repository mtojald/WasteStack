"""Estrutura da API de mapas (Geoapify): sem chave nada acontece; com chave, o pedido sai certo e a chave não vaza.

Nenhum teste acessa a internet: a chamada HTTP é substituída por uma resposta falsa.
"""
import io
import json
import sys
import urllib.error
import urllib.parse
from pathlib import Path

import geopandas as gpd
import pandas as pd
import pytest
from shapely.geometry import box

RAIZ = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(RAIZ / "src"))
from wastestack import geoapify  # noqa: E402
from wastestack.destino import cobertura_isocronas  # noqa: E402


def test_sem_chave_nao_faz_nada(tmp_path, monkeypatch):
    monkeypatch.delenv(geoapify.VARIAVEL, raising=False)
    assert not geoapify.tem_chave(tmp_path)
    with pytest.raises(geoapify.ChaveAusente):
        geoapify.isocrona(-8.05, -34.9, raiz=tmp_path)


def test_chave_lida_do_env(tmp_path, monkeypatch):
    monkeypatch.delenv(geoapify.VARIAVEL, raising=False)
    (tmp_path / ".env").write_text(f"# comentário\n{geoapify.VARIAVEL}=abc123\n", encoding="utf-8")
    assert geoapify.chave(tmp_path) == "abc123"


class _Resp(io.BytesIO):
    def __enter__(self):
        return self

    def __exit__(self, *a):
        return False


def test_pedido_de_isocrona(tmp_path, monkeypatch):
    monkeypatch.setenv(geoapify.VARIAVEL, "segredo-xyz")
    monkeypatch.setattr(geoapify, "PAUSA_S", 0)
    visto = {}

    def falso(req, timeout=0):
        visto["url"] = req.full_url
        return _Resp(json.dumps({"type": "FeatureCollection", "features": []}).encode())

    monkeypatch.setattr(geoapify.urllib.request, "urlopen", falso)
    geoapify.isocrona(-8.05, -34.9, minutos=15, raiz=tmp_path)
    q = urllib.parse.parse_qs(urllib.parse.urlparse(visto["url"]).query)
    assert visto["url"].startswith("https://api.geoapify.com/v1/isoline?")
    assert q["mode"] == ["walk"] and q["range"] == ["900"] and q["type"] == ["time"]


def test_erro_nao_mostra_a_chave(tmp_path, monkeypatch):
    monkeypatch.setenv(geoapify.VARIAVEL, "segredo-xyz")

    def falso(req, timeout=0):
        raise urllib.error.HTTPError(req.full_url, 401, "não autorizado", {}, io.BytesIO(b"chave segredo-xyz invalida"))

    monkeypatch.setattr(geoapify.urllib.request, "urlopen", falso)
    with pytest.raises(RuntimeError) as e:
        geoapify.lugares_reciclagem(raiz=tmp_path)
    assert "segredo-xyz" not in str(e.value)


def test_recusa_coordenada_fora_do_recife(tmp_path, monkeypatch):
    monkeypatch.setenv(geoapify.VARIAVEL, "x")
    with pytest.raises(ValueError):
        geoapify.isocrona(-23.5, -46.6, raiz=tmp_path)


def test_cobertura_a_pe_por_area():
    # dois bairros quadrados de 1 km²; a isócrona cobre metade do primeiro
    b = gpd.GeoDataFrame({"bairro_codigo": ["1", "2"], "bairro_nome": ["A", "B"]},
                         geometry=[box(0, 0, 1000, 1000), box(1000, 0, 2000, 1000)], crs=31985).to_crs(4326)
    pop = pd.DataFrame({"bairro_codigo": ["1", "2"], "populacao": [1000, 3000]})
    iso = gpd.GeoDataFrame(geometry=[box(0, 0, 500, 1000)], crs=31985).to_crs(4326)
    r = cobertura_isocronas(b, pop, iso)
    assert abs(r["populacao_coberta"] - 500) <= 1
    assert r["pct_coberta"] == 12.5
    assert r["bairros_menos_de_10pct"] == ["B"]
