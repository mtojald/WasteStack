"""Classificação e agrupamento dos focos do 156 no servidor (app/focos_156.py) e a rota /api/mapa/focos.

O servidor lê os arquivos de data/bronze/156/, classifica cada chamado como resíduo (ou descarta), conserta 
coordenadas tortas, agrupa por ponto (~11 m, 4 casas decimais) e devolve GeoJSON pronto. Os testes puros 
usam CSVs sintéticos; dois testes de integração batem na API (um com dados reais já versionados, outro 
isolado numa pasta temporária).
"""
import sys
from pathlib import Path

import pytest

RAIZ = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(RAIZ))
from app import focos_156  # noqa: E402

BRONZE_156 = RAIZ / "data" / "bronze" / "156"
TEM_156_REAL = BRONZE_156.exists() and any(BRONZE_156.glob("*.csv"))


# ------------------------------------------------------------------ classificar_servico
def test_classificar_servico_mapeado_e_canonico():
    assert focos_156.classificar_servico("REMOCAO DE ENTULHOS") == ("entulho", "Remoção de entulhos")
    assert focos_156.classificar_servico("LIMPEZA DE CANAL") == ("canal", "Limpeza de canal")
    # acento e caixa não importam: normaliza antes de procurar no mapa
    assert focos_156.classificar_servico("Remoção de Entulhos") == ("entulho", "Remoção de entulhos")


def test_classificar_servico_fallback_infere_categoria_e_formata_nome():
    cat, nome = focos_156.classificar_servico("LIXO NA CALÇADA DA ESQUINA")
    assert cat == "entulho"  # tem "LIXO", não casa no mapa, cai no padrão
    assert nome == "Lixo na calçada da esquina"  # primeira letra maiúscula, resto minúsculo


@pytest.mark.parametrize("descricao", [
    "PALESTRA SOBRE O LIXO",      # tem palavra de resíduo, mas está na lista de exclusão
    "DOACAO DE ENTULHO",          # idem
    "ILUMINACAO PUBLICA",         # nenhuma palavra de resíduo
    "",                           # vazio
    "   ",                        # só espaço
])
def test_classificar_servico_descarta(descricao):
    assert focos_156.classificar_servico(descricao) is None


# ------------------------------------------------------------------ _inferir_categoria
@pytest.mark.parametrize("chave, esperado", [
    ("LIMPEZA DE GALERIA X", "canal"),
    ("DESCARTE IRREGULAR DE PODA", "critico"),
    ("VARRICAO DA PRACA", "capinacao"),
    ("REGULARIZAR COLETA DOMICILIAR", "coleta"),
    ("QUALQUER OUTRA COISA COM LIXO", "entulho"),
])
def test_inferir_categoria(chave, esperado):
    assert focos_156._inferir_categoria(chave) == esperado


# ------------------------------------------------------------------ _nivel_por_volume
@pytest.mark.parametrize("volume, nivel", [
    (0, "baixo"), (4, "baixo"), (5, "medio"), (14, "medio"),
    (15, "alto"), (29, "alto"), (30, "cronico"), (120, "cronico"),
])
def test_nivel_por_volume(volume, nivel):
    assert focos_156._nivel_por_volume(volume) == nivel


# ------------------------------------------------------------------ _corrigir_coord
def test_corrigir_coord_decimais_normais():
    assert focos_156._corrigir_coord("-8.05", 1, -8.35, -7.80) == -8.05
    assert focos_156._corrigir_coord("-8,05", 1, -8.35, -7.80) == -8.05  # vírgula decimal
    assert focos_156._corrigir_coord("-34.90", 2, -35.20, -34.70) == -34.90


def test_corrigir_coord_conserta_ponto_faltando():
    # coordenada sem ponto decimal: reinsere o ponto após os dígitos inteiros
    assert focos_156._corrigir_coord("-805000", 1, -8.35, -7.80) == -8.05
    assert focos_156._corrigir_coord("-3490000", 2, -35.20, -34.70) == -34.90


@pytest.mark.parametrize("valor, dig, lo, hi, esperado", [
    ("-80.852.089", 1, -8.35, -7.80, -8.0852089),
    ("-349.490.991", 2, -35.20, -34.70, -34.9490991),
    ("-8.039.676.204.295", 1, -8.35, -7.80, -8.039676204295),
    ("-34.881.222.867.394", 2, -35.20, -34.70, -34.881222867394),
])
def test_corrigir_coord_conserta_multiplos_pontos(valor, dig, lo, hi, esperado):
    assert focos_156._corrigir_coord(valor, dig, lo, hi) == pytest.approx(esperado)


@pytest.mark.parametrize("valor, dig, lo, hi", [
    ("-9.0", 1, -8.35, -7.80),     # fora da faixa
    ("", 1, -8.35, -7.80),         # vazio
    ("nan", 1, -8.35, -7.80),      # nulo textual
    ("1.5e2", 1, -8.35, -7.80),    # notação científica: recusada
    ("5", 1, -8.35, -7.80),        # poucos dígitos e fora da faixa
])
def test_corrigir_coord_recusa(valor, dig, lo, hi):
    assert focos_156._corrigir_coord(valor, dig, lo, hi) is None


# ------------------------------------------------------------------ _listar_arquivos
def test_listar_arquivos_extrai_ano_e_ordena_do_mais_recente(tmp_path):
    for nome in ("156_2024.csv", "156_2025.csv", "156_2026.csv"):
        (tmp_path / nome).write_text("latitude,longitude,servico_descricao\n", encoding="utf-8")
    itens = focos_156._listar_arquivos(tmp_path)
    assert list(itens) == ["2026", "2025", "2024"]  # mais recente primeiro
    assert focos_156._listar_arquivos(tmp_path / "nao_existe") == {}


# ------------------------------------------------------------------ obter_focos (fluxo completo)
CSV = (
    "latitude,longitude,servico_descricao\n"
    "-8.05,-34.90,REMOCAO DE ENTULHOS\n"      # válido, entulho
    "-8.05,-34.90,Remoção de Entulhos\n"      # mesmo ponto -> agrupa (volume 2)
    "-8.06,-34.91,LIMPEZA DE CANAL\n"         # válido, canal
    "-8.07,-34.92,PALESTRA SOBRE O LIXO\n"    # excluído
    "-8.08,-34.93,ILUMINACAO PUBLICA\n"       # sem palavra de resíduo
    "abc,def,REMOCAO DE ENTULHOS\n"           # resíduo, mas coordenada inválida
)


def _pasta_com_csv(tmp_path, ano="2099", conteudo=CSV):
    pasta = tmp_path / "156"
    pasta.mkdir(exist_ok=True)
    (pasta / f"156_{ano}.csv").write_text(conteudo, encoding="utf-8")
    return pasta


def test_obter_focos_agrupa_classifica_e_formata(tmp_path):
    r = focos_156.obter_focos(_pasta_com_csv(tmp_path), "2099")
    assert r["ano"] == "2099" and r["anos_disponiveis"] == ["2099"]
    assert r["chamados_validos"] == 3   # duas linhas de entulho + uma de canal
    assert r["total_focos"] == 2        # dois pontos distintos
    gj = r["geojson"]
    assert gj["type"] == "FeatureCollection" and len(gj["features"]) == 2
    por_cat = {f["properties"]["categoria"]: f for f in gj["features"]}
    ent = por_cat["entulho"]["properties"]
    assert ent["volume_estimado"] == 2
    assert ent["categoria_rotulo"] == "Entulho e remoção"
    assert ent["icone"] == "entulho-baixo"           # volume 2 -> baixo
    assert ent["servicos"] == "Remoção de entulhos (2)"
    # GeoJSON guarda [lon, lat] nessa ordem
    assert por_cat["entulho"]["geometry"]["coordinates"] == [-34.90, -8.05]
    assert "canal" in por_cat


def test_obter_focos_todos_agrega_varios_anos(tmp_path):
    pasta = _pasta_com_csv(tmp_path, "2098")
    (pasta / "156_2099.csv").write_text(CSV, encoding="utf-8")
    r = focos_156.obter_focos(pasta, "todos")
    assert r["ano"] == "todos"
    assert set(r["anos_disponiveis"]) == {"2098", "2099"}
    assert r["chamados_validos"] == 6   # os 3 válidos de cada arquivo
    assert r["total_focos"] == 2        # mesmos dois pontos, agrupados entre arquivos


def test_obter_focos_ano_inexistente_e_pasta_vazia(tmp_path):
    with pytest.raises(ValueError):
        focos_156.obter_focos(_pasta_com_csv(tmp_path, "2099"), "1998")
    with pytest.raises(FileNotFoundError):
        focos_156.obter_focos(tmp_path / "vazio")


def test_obter_focos_usa_cache_quando_o_arquivo_nao_muda(tmp_path):
    pasta = _pasta_com_csv(tmp_path, "2097")
    primeiro = focos_156.obter_focos(pasta, "2097")
    segundo = focos_156.obter_focos(pasta, "2097")
    assert segundo is primeiro  # mesmo objeto: veio do cache


def test_obter_focos_aceita_ponto_e_virgula_e_latin1(tmp_path):
    pasta = tmp_path / "156"
    pasta.mkdir()
    conteudo = (
        "latitude;longitude;SERVICO_DESCRICAO\n"
        "-80.852.089;-349.490.991;REMOÇÃO DE ENTULHOS\n"
        "-8,05;-34,90;LIMPEZA DE CANAL\n"
    )
    (pasta / "156_2096.csv").write_bytes(conteudo.encode("latin-1"))

    r = focos_156.obter_focos(pasta, "2096")
    assert r["chamados_validos"] == 2
    assert r["total_focos"] == 2


# ------------------------------------------------------------------ API /api/mapa/focos
@pytest.mark.skipif(not TEM_156_REAL, reason="CSVs reais do 156 não presentes em data/bronze/156/")
def test_api_focos_com_dados_reais(api):
    r = api.get("/api/mapa/focos")
    assert r.status_code == 200, r.text
    d = r.json()
    anos = d["anos_disponiveis"]
    assert {"2024", "2025", "2026"} <= set(anos)
    assert anos == sorted(anos, reverse=True)  
    assert d["ano"] == anos[0]
    assert d["chamados_validos"] > 0 and d["total_focos"] > 0
    assert d["geojson"]["type"] == "FeatureCollection" and d["geojson"]["features"]
    props = d["geojson"]["features"][0]["properties"]
    assert set(props) == {"volume_estimado", "categoria", "categoria_rotulo", "icone", "servicos"}
    assert props["categoria"] in focos_156.ROTULOS_CATEGORIA


def test_api_focos_isolada_numa_pasta_temporaria(api, monkeypatch, tmp_path):
    _pasta_com_csv(tmp_path, "2099")
    monkeypatch.setattr(api.servidor, "BRONZE", tmp_path)
    d = api.get("/api/mapa/focos?ano=2099").json()
    assert d["total_focos"] == 2 and d["chamados_validos"] == 3
    # período inexistente -> 404 (ValueError vira HTTP 404 na rota)
    assert api.get("/api/mapa/focos?ano=1500").status_code == 404


def test_api_focos_sem_arquivos_responde_404(api, monkeypatch, tmp_path):
    monkeypatch.setattr(api.servidor, "BRONZE", tmp_path / "sem_bronze")
    assert api.get("/api/mapa/focos").status_code == 404
