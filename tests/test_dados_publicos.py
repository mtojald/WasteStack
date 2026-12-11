"""Endpoint /api/dados-publicos (resumo "Recife em Dados", notebook 28).

O resumo agregado é gerado pelo pipeline e versionado em data/gold/dados_publicos_resumo.json.
A API o entrega inteiro ao gestor e sem a referência técnica ao cidadão. Aqui conferimos:

1. os números que o resumo expõe batem com as tabelas Gold do pipeline (cruzamento com a Silver é pulado
   quando a Silver não está presente — só a Gold é versionada no repositório);
2. o perfil cidadão não recebe `fonte_tecnica`; o gestor recebe;
3. os textos de interpretação continuam verdadeiros com os dados atuais;
4. o resumo é só agregado: nenhuma rua do 156 vaza para a resposta pública.

A antiga página React "Recife em Dados" e os protótipos HTML foram removidos do front (o MVP agora é o
WasteTrace, ver test_mapa.py); por isso os testes que liam web/src e app/static/ saíram.
"""
import json
from pathlib import Path

import pandas as pd
import pytest

RAIZ = Path(__file__).resolve().parents[1]
GOLD, SILVER = RAIZ / "data" / "gold", RAIZ / "data" / "silver"

# A Silver não é versionada (só a Gold); os cruzamentos com a fonte são pulados quando ela não está montada.
TEM_SILVER = (SILVER / "ocorrencia_156.parquet").exists()
so_com_silver = pytest.mark.skipif(not TEM_SILVER, reason="Silver não montada (rode o pipeline); só a Gold vem versionada")


def _gold(nome):
    return pd.read_parquet(GOLD / f"{nome}.parquet")


def _json(pasta, nome):
    return json.loads((pasta / f"{nome}.json").read_text(encoding="utf-8"))


@pytest.fixture()
def dados(api):
    r = api.get("/api/dados-publicos?perfil=gestor", headers=api.gestor())
    assert r.status_code == 200, r.text
    return r.json()


def test_resumo_servido_e_estruturado(dados):
    """O resumo chega inteiro, com os 10 temas e o mapa por RPA."""
    assert set(dados["temas"]) == {"territorio", "central156", "agua", "morros", "coleta", "descarte", "feiras",
                                   "orcamento", "cobertura"}
    assert len(dados["mapa"]["rpas"]) == 6
    assert len(dados["mapa"]["bairros"]) == dados["temas"]["territorio"]["bairros"]


def test_api_entrega_os_recortes_iguais_a_gold(dados):
    """Cada recorte que o resumo expõe bate com a tabela Gold que o pipeline gravou."""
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


@so_com_silver
def test_recortes_conferem_com_a_silver(dados):
    """Defesa Civil por grupo e localização do 156: validações gravadas na Silver pelo pipeline."""
    t = dados["temas"]
    vdc, vl = _json(SILVER, "validacao_defesa_civil"), _json(SILVER, "validacao_localizacao_156")
    assert {g["grupo"]: g["acoes"] for g in t["morros"]["por_grupo"]} == vdc["por_grupo"]
    assert t["central156"]["localizacao"]["por_metodo_pct"]["coordenada"] == vl["recorte_por_metodo_pct"]["coordenada"]
    assert t["central156"]["teste"]["chamados"] == _json(GOLD, "validacao_motor_temporal")["demandas_recorte_teste"]


def test_cidadao_nao_recebe_referencia_tecnica(api):
    cid = api.get("/api/dados-publicos").json()
    ges = api.get("/api/dados-publicos?perfil=gestor", headers=api.gestor()).json()
    assert all("fonte_tecnica" in f for f in ges["figuras"].values())
    assert not any("fonte_tecnica" in f for f in cid["figuras"].values())
    assert not any("fonte_tecnica" in t for t in cid["temas"].values())
    assert all("fonte_tecnica" in t for t in ges["temas"].values())
    # o cidadão ainda recebe a fonte e o período de cada tema
    assert all(t["fonte"] and t["periodo"] for t in cid["temas"].values())


def test_textos_fixos_continuam_verdadeiros(dados):
    """Frases de interpretação que o resumo não calcula; se os dados mudarem de sentido, o teste avisa."""
    t = dados["temas"]
    c = t["central156"]
    # 03: "Drenagem: menos chamados, a maior espera."
    assert min(c["por_categoria"], key=c["por_categoria"].get) == "drenagem"
    assert max(c["mediana_dias"], key=c["mediana_dias"].get) == "drenagem"
    # 04: "o histórico de chamados é hoje o melhor guia. O modelo ainda não o supera."
    teste = t["cobertura"]["teste"]
    assert teste["ruas"] > teste["score"] and teste["historico"] > teste["score"]
    # 06: "O morro concentra a prioridade."
    reg = t["morros"]["regime_prioridade"]
    parte = {k: v["acima_limiar"] / reg["totais"]["acima_limiar"] for k, v in reg["por_regime"].items()}
    assert max(parte, key=parte.get) == "morro" and t["morros"]["pct_morro"] > 50
    # 07: "Quem mais precisa é quem mais reclama? Não."
    assert abs(t["cobertura"]["correlacao"]) < 0.3


def test_resumo_por_perfil_sem_dados_pessoais(api):
    """Só agregados: nenhuma rua do 156 (reincidência por logradouro) aparece no resumo público."""
    cid = api.get("/api/dados-publicos").json()
    reinc = pd.read_parquet(GOLD / "base156_reincidencia_logradouro.parquet")
    texto_resumo = str(cid).lower()
    assert not any(r.lower() in texto_resumo for r in reinc.logradouro_norm.head(300) if len(r) > 12)
