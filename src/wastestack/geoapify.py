"""Cliente mínimo da Geoapify para o pipeline (em lote, nunca no navegador).

Uso previsto (notebook 05):
1. a equipe cria a chave no site da Geoapify e põe no arquivo `.env` da raiz: `GEOAPIFY_API_KEY=...`
   (o `.env` está no `.gitignore`; o `.env.example` mostra o formato, sem chave);
2. `coletar_bronze()` pede à API só o que é público (pontos de descarte da prefeitura e endereços de
   equipamentos) e grava as respostas no Bronze, com data, md5 e a atribuição exigida;
3. o notebook 29 lê esses arquivos e calcula a população a pé de um ponto de descarte.

Regra de privacidade: nada de `data/bronze/_restrito/`, nenhum endereço do 156 e nada que identifique pessoa
vai para a API. Sem chave, as funções levantam `ChaveAusente` e o notebook 05 pula a etapa.
O plano grátis da Geoapify permite guardar os resultados, com atribuição ("Powered by Geoapify" e OpenStreetMap).
"""
import hashlib
import json
import os
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import date
from pathlib import Path

from .config import BRONZE, LAT_MAX, LAT_MIN, LON_MAX, LON_MIN, RAIZ, SILVER

BASE = "https://api.geoapify.com"
VARIAVEL = "GEOAPIFY_API_KEY"
ATRIBUICAO = "Powered by Geoapify · © colaboradores do OpenStreetMap"
PAUSA_S = 0.25            # abaixo do limite de 5 pedidos por segundo do plano grátis
TIPOS_PUBLICOS = ("ecoestação", "PEV", "ecoponto", "cooperativa")
CENTRO_RECIFE = (-34.8811, -8.0539)   # lon, lat (Marco Zero, aproximado), só para dar preferência a resultados no Recife


class ChaveAusente(RuntimeError):
    """A chave da Geoapify não foi definida (variável de ambiente ou .env)."""


def _ler_env(raiz=RAIZ):
    arq = Path(raiz) / ".env"
    if not arq.exists():
        return {}
    valores = {}
    for linha in arq.read_text(encoding="utf-8").splitlines():
        linha = linha.strip()
        if linha and not linha.startswith("#") and "=" in linha:
            k, v = linha.split("=", 1)
            valores[k.strip()] = v.strip().strip('"').strip("'")
    return valores


def chave(raiz=RAIZ):
    valor = os.environ.get(VARIAVEL) or _ler_env(raiz).get(VARIAVEL, "")
    if not valor:
        raise ChaveAusente(f"Defina {VARIAVEL} no arquivo .env da raiz do repositório (veja .env.example).")
    return valor


def tem_chave(raiz=RAIZ):
    try:
        chave(raiz)
        return True
    except ChaveAusente:
        return False


def _mascarar(texto, segredo):
    return texto.replace(segredo, "***") if segredo else texto


def _pedir(caminho, params=None, corpo=None, raiz=RAIZ, tentativas=2):
    segredo = chave(raiz)
    url = f"{BASE}{caminho}?" + urllib.parse.urlencode({**(params or {}), "apiKey": segredo})
    dados = json.dumps(corpo).encode("utf-8") if corpo is not None else None
    req = urllib.request.Request(url, data=dados, headers={"Content-Type": "application/json"} if dados else {})
    for tentativa in range(tentativas):
        try:
            with urllib.request.urlopen(req, timeout=60) as resp:
                time.sleep(PAUSA_S)
                return json.loads(resp.read().decode("utf-8"))
        except urllib.error.HTTPError as e:
            if e.code == 429 and tentativa + 1 < tentativas:
                time.sleep(2)
                continue
            raise RuntimeError(_mascarar(f"Geoapify respondeu {e.code} em {caminho}: {e.read()[:300]!r}", segredo)) from None
        except urllib.error.URLError as e:
            raise RuntimeError(_mascarar(f"Sem acesso à Geoapify ({caminho}): {e.reason}", segredo)) from None


def _no_recife(lat, lon):
    if not (LAT_MIN <= lat <= LAT_MAX and LON_MIN <= lon <= LON_MAX):
        raise ValueError(f"coordenada fora da caixa do Recife: {lat}, {lon}")


def isocrona(lat, lon, minutos=15, modo="walk", **kw):
    """Área alcançada em `minutos` (a pé, por padrão) a partir de um ponto público."""
    _no_recife(lat, lon)
    return _pedir("/v1/isoline", {"lat": lat, "lon": lon, "type": "time", "mode": modo, "range": int(minutos * 60)}, **kw)


def lugares_reciclagem(limite=500, **kw):
    """Pontos de reciclagem do OpenStreetMap dentro da caixa do Recife (categoria service.recycling)."""
    filtro = f"rect:{LON_MIN},{LAT_MAX},{LON_MAX},{LAT_MIN}"
    return _pedir("/v2/places", {"categories": "service.recycling", "filter": filtro, "limit": limite}, **kw)


def geocodificar(endereco, bairro="", **kw):
    """Coordenada candidata para o endereço de um equipamento público. O resultado precisa ser conferido."""
    texto = ", ".join(x for x in (endereco, bairro, "Recife", "PE", "Brasil") if x)
    return _pedir("/v1/geocode/search", {"text": texto, "filter": "countrycode:br", "format": "json", "limit": 1,
                                         "bias": f"proximity:{CENTRO_RECIFE[0]},{CENTRO_RECIFE[1]}"}, **kw)


def planejar_rotas(agentes, tarefas, modo="drive", **kw):
    """Rota otimizada (problema de roteirização de veículos) para a rota do dia por setor (tarefa P-M3).

    `agentes`: [{"start_location": [lon, lat], "pickup_capacity": n}, ...]; `tarefas`: [{"location": [lon, lat]}, ...].
    """
    return _pedir("/v1/routeplanner", corpo={"mode": modo, "agents": agentes, "jobs": tarefas}, **kw)


def _gravar(pasta, nome, conteudo):
    pasta.mkdir(parents=True, exist_ok=True)
    dados = json.dumps(conteudo, ensure_ascii=False).encode("utf-8") if not isinstance(conteudo, bytes) else conteudo
    (pasta / nome).write_bytes(dados)
    return {"arquivo": nome, "md5": hashlib.md5(dados).hexdigest(), "bytes": len(dados)}


def coletar_bronze(silver=SILVER, destino=BRONZE / "geoapify", hoje=None, minutos=15, raiz=RAIZ, contexto=None):
    """Busca na API só dados públicos e grava no Bronze. Retorna o manifesto."""
    import csv
    import geopandas as gpd

    chave(raiz)   # falha cedo, antes de ler arquivos
    pasta = Path(destino) / (hoje or date.today().isoformat())
    pontos = gpd.read_parquet(Path(silver) / "ponto_descarte.parquet")
    publicos = pontos[pontos.tipo.isin(TIPOS_PUBLICOS) & pontos.geometry.notna()].copy()
    publicos["chave_xy"] = publicos.geometry.apply(lambda g: (round(g.y, 5), round(g.x, 5)))
    publicos = publicos.drop_duplicates("chave_xy")

    feicoes = []
    for r in publicos.itertuples():
        resp = isocrona(r.geometry.y, r.geometry.x, minutos=minutos, raiz=raiz)
        for f in resp.get("features", []):
            f["properties"] = {"ponto_id": r.ponto_id, "tipo": r.tipo, "minutos": minutos, "modo": "walk"}
            feicoes.append(f)
    arquivos = [_gravar(pasta, f"isocronas_{minutos}min_pe.geojson", {"type": "FeatureCollection", "features": feicoes})]
    arquivos.append(_gravar(pasta, "osm_reciclagem.geojson", lugares_reciclagem(raiz=raiz)))

    candidatos = []
    pendentes = pontos[pontos.geometry.isna()]
    for r in pendentes.itertuples():
        resp = geocodificar(r.endereco_fonte or "", r.bairro_fonte or "", raiz=raiz)
        res = (resp.get("results") or [{}])[0]
        candidatos.append({"nome": r.nome, "endereco": r.endereco_fonte, "bairro": r.bairro_fonte, "lat": res.get("lat"),
                           "lon": res.get("lon"), "confianca": (res.get("rank") or {}).get("confidence"),
                           "origem": "Geoapify (candidato: conferir na vistoria de mesa)"})
    if contexto:
        with open(Path(contexto) / "pontos_externos.csv", encoding="utf-8", newline="") as fh:
            for r in csv.DictReader(fh, delimiter=";"):
                if r.get("origem_coordenada") == "pendente":
                    resp = geocodificar(r["endereco"], r["bairro"], raiz=raiz)
                    res = (resp.get("results") or [{}])[0]
                    candidatos.append({"nome": r["nome"], "endereco": r["endereco"], "bairro": r["bairro"], "lat": res.get("lat"),
                                       "lon": res.get("lon"), "confianca": (res.get("rank") or {}).get("confidence"),
                                       "origem": "Geoapify (candidato: conferir na vistoria de mesa)"})
    arquivos.append(_gravar(pasta, "geocodificacao_candidata.json", candidatos))

    manifesto = {"registrado_em": date.today().isoformat(), "fonte": "Geoapify (dados do OpenStreetMap)",
                 "atribuicao": ATRIBUICAO, "pontos_consultados": int(len(publicos)), "isocronas": len(feicoes),
                 "geocodificacoes": len(candidatos), "arquivos": arquivos,
                 "privacidade": "só equipamentos públicos de descarte e endereços de programas; nenhum dado do 156 ou de pessoas"}
    _gravar(pasta, "_manifesto.json", manifesto)
    return manifesto
