from collections import Counter
from functools import lru_cache
from pathlib import Path
import re
import threading
import unicodedata

import pandas as pd

ROTULOS_CATEGORIA = {
    "entulho": "Entulho e remoção",
    "canal": "Canais e drenagem",
    "critico": "Ponto crítico e fiscalização",
    "capinacao": "Capinação e varrição",
    "coleta": "Coleta e equipamentos",
}

PALAVRAS_RESIDUO = (
    "ENTULHO", "LIXO", "LIMPEZA", "CAPINACAO",
    "PONTO CRITICO", "DESCARTE IRREGULAR", "REMOCAO MECANIZADA",
    "REMOCAO DE PODA", "COLETA", "VARRICAO",
    "PAPELEIRA", "CONTENEDOR", "CACAMBA", "PEV",
)

EXCLUIR = ("PALESTRA", "DOACAO", "DANO CAUSADO", "COQUEIROS")

MAPA_SERVICOS = {
    "REMOCAO DE ENTULHOS": ("Remoção de entulhos", "entulho"),
    "REMOCAO MECANIZADA": ("Remoção mecanizada de resíduos", "entulho"),
    "REMOCAO DE PODA DO CIDADAO": ("Remoção de poda do cidadão", "entulho"),
    "RECLAMACAO LIMPEZA URBANA": ("Reclamação de limpeza urbana", "entulho"),
    "LIMPEZA DE CANAL": ("Limpeza de canal", "canal"),
    "LIMPEZA DE CANALETA": ("Limpeza de canaleta", "canal"),
    "LIMPEZA DE GALERIAS E VALETAS": ("Limpeza de galerias e valetas", "canal"),
    "ERRADICACAO PONTO CRITICO LIXO - ACAO SOCIOAMBIENTAL": ("Erradicação de ponto crítico de lixo", "critico"),
    "PONTO CRITICO-CATADOR": ("Ponto crítico (catador)", "critico"),
    "FISCALIZACAO DE DESCARTE IRREGULAR DE PODA": ("Fiscalização de descarte irregular de poda", "critico"),
    "CAPINACAO DE PRACAS AREAS VERD": ("Capinação de praças e áreas verdes", "capinacao"),
    "CAPINACAO EM VIA NAO PAVIMENTADA": ("Capinação em via não pavimentada", "capinacao"),
    "CAPINACAO EM VIA PAVIMENTADA": ("Capinação em via pavimentada", "capinacao"),
    "IMPLANTACAO DE VARRICAO DE VIAS PAVIMENTADA": ("Implantação de varrição em via pavimentada", "capinacao"),
    "REGULARIZACAO DE VARRICAO DE VIA OU ESVAZIAR PAPELEIRA": ("Regularização de varrição ou esvaziamento de papeleira", "capinacao"),
    "LIMPEZA DE ESCADARIAS": ("Limpeza de escadarias", "capinacao"),
    "LIMPEZA DE PRACAS": ("Limpeza de praças", "capinacao"),
    "LIMPEZA DE RUAS - EVENTOS": ("Limpeza de ruas (eventos)", "capinacao"),
    "REGULARIZAR COLETA DOMICILIAR": ("Regularização de coleta domiciliar", "coleta"),
    "REG. COLETA SELETIVA": ("Regularização de coleta seletiva", "coleta"),
    "IMP. COLETA SELETIVA": ("Implantação de coleta seletiva", "coleta"),
    "IMPLANTACAO DE PEV": ("Implantação de PEV", "coleta"),
    "MANUTENCAO EM PEV": ("Manutenção em PEV", "coleta"),
    "INSTALACAO DE CONTENEDORES DE LIXO": ("Instalação de contêineres de lixo", "coleta"),
    "INSTALACAO DE PAPELEIRAS": ("Instalação de papeleiras", "coleta"),
    "AVAL. INST. DE CESTAS DE LIXO": ("Avaliação para instalação de cestas de lixo", "coleta"),
    "MUDANCA DE PONTO DE CONFINAMENTO DE LIXO": ("Mudança de ponto de confinamento de lixo", "coleta"),
    "RECLAMACAO CONTENEDOR-CACAMBA ESTACIONARIA": ("Reclamação de contêiner ou caçamba estacionária", "coleta"),
}

_CACHE: dict[str, tuple[tuple, dict]] = {}
_TRAVA_CACHE = threading.Lock()


def _normalizar(texto: str) -> str:
    sem_acento = unicodedata.normalize("NFKD", texto).encode("ascii", "ignore").decode("ascii")
    return sem_acento.strip().upper()


def _inferir_categoria(chave: str) -> str:
    if any(t in chave for t in ("CANAL", "GALERIA", "VALETA")):
        return "canal"
    if any(t in chave for t in ("PONTO CRITICO", "DESCARTE IRREGULAR")):
        return "critico"
    if any(t in chave for t in ("CAPINACAO", "VARRICAO", "PRACA", "ESCADARIA")):
        return "capinacao"
    if any(t in chave for t in ("COLETA", "PEV", "CONTENEDOR", "CACAMBA", "PAPELEIRA", "CESTA")):
        return "coleta"
    return "entulho"


@lru_cache(maxsize=512)
def classificar_servico(descricao_bruta: str) -> tuple[str, str] | None:
    chave = _normalizar(descricao_bruta)
    if not chave:
        return None
    if not any(p in chave for p in PALAVRAS_RESIDUO) or any(e in chave for e in EXCLUIR):
        return None
    if chave in MAPA_SERVICOS:
        nome, cat = MAPA_SERVICOS[chave]
        return cat, nome
    limpo = descricao_bruta.strip().lower()
    nome_fallback = limpo[0].upper() + limpo[1:] if limpo else "Serviço de limpeza urbana"
    return _inferir_categoria(chave), nome_fallback


def _nivel_por_volume(volume: int) -> str:
    if volume >= 30:
        return "cronico"
    if volume >= 15:
        return "alto"
    if volume >= 5:
        return "medio"
    return "baixo"


def _listar_arquivos(pasta: Path) -> dict[str, Path]:
    if not pasta.exists():
        return {}
    itens = {}
    for arq in pasta.glob("*.csv"):
        match = re.search(r"(20\d{2})", arq.stem)
        chave = match.group(1) if match else arq.stem
        itens[chave] = arq
    return dict(sorted(itens.items(), key=lambda x: x[0], reverse=True))


def _corrigir_coord(valor: str, digitos_inteiros: int, minimo: float, maximo: float) -> float | None:
    s = valor.strip().replace(" ", "")
    if not s or s.lower() == "nan":
        return None

    candidato = s.replace(",", ".")
    if candidato.count(".") <= 1:
        try:
            num = float(candidato)
            if minimo <= num <= maximo:
                return num
        except ValueError:
            pass

    if "e" in s.lower():
        return None

    negativo = s.startswith("-")
    digitos = "".join(ch for ch in s if ch.isdigit())
    if len(digitos) <= digitos_inteiros:
        return None

    try:
        num = float(f"{digitos[:digitos_inteiros]}.{digitos[digitos_inteiros:]}")
    except ValueError:
        return None

    if negativo:
        num = -num

    return num if minimo <= num <= maximo else None


def _ler_colunas_156(caminho: Path) -> pd.DataFrame:
    for enc in ("utf-8-sig", "latin-1"):
        try:
            cab = pd.read_csv(caminho, sep=",", nrows=0, encoding=enc)
            sep = ","
            if len(cab.columns) <= 1:
                cab = pd.read_csv(caminho, sep=";", nrows=0, encoding=enc)
                sep = ";"
            cols = {c.strip().lower(): c for c in cab.columns}
            col_lat = cols.get("latitude")
            col_lon = cols.get("longitude")
            col_serv = cols.get("servico_descricao")
            if not (col_lat and col_lon and col_serv):
                return pd.DataFrame(columns=["lat", "lon", "servico"])
            df = pd.read_csv(
                caminho,
                sep=sep,
                encoding=enc,
                usecols=[col_lat, col_lon, col_serv],
                dtype=str,
                na_filter=False,
            )
            return df.rename(columns={col_lat: "lat", col_lon: "lon", col_serv: "servico"})
        except UnicodeDecodeError:
            continue
    return pd.DataFrame(columns=["lat", "lon", "servico"])


def _processar_arquivos(arquivos: list[Path]) -> tuple[int, dict]:
    agrupados: dict[tuple[float, float], list] = {}
    validos = 0

    for arq in arquivos:
        df = _ler_colunas_156(arq)
        if df.empty:
            continue

        for la_raw, lo_raw, serv in zip(df["lat"], df["lon"], df["servico"]):
            res = classificar_servico(serv)
            if res is None:
                continue

            la = _corrigir_coord(la_raw, 1, -8.35, -7.80)
            lo = _corrigir_coord(lo_raw, 2, -35.20, -34.70)
            if la is None or lo is None:
                continue

            cat, nome_fmt = res
            chave = (round(la, 4), round(lo, 4))
            foco = agrupados.get(chave)
            if foco is None:
                foco = [la, lo, 0, Counter(), Counter()]
                agrupados[chave] = foco
            foco[2] += 1
            foco[3][cat] += 1
            foco[4][nome_fmt] += 1
            validos += 1

    features = []
    for la, lo, volume, cont_cat, cont_serv in agrupados.values():
        cat_principal = cont_cat.most_common(1)[0][0]
        nivel = _nivel_por_volume(volume)
        servicos_fmt = " · ".join(
            f"{nome} ({qtd})" if qtd > 1 else nome
            for nome, qtd in cont_serv.most_common(3)
        )
        features.append({
            "type": "Feature",
            "geometry": {"type": "Point", "coordinates": [lo, la]},
            "properties": {
                "volume_estimado": volume,
                "categoria": cat_principal,
                "categoria_rotulo": ROTULOS_CATEGORIA[cat_principal],
                "icone": f"{cat_principal}-{nivel}",
                "servicos": servicos_fmt,
            },
        })

    return validos, {"type": "FeatureCollection", "features": features}


def obter_focos(pasta_156: Path, ano: str | None = None) -> dict:
    disponiveis = _listar_arquivos(pasta_156)
    if not disponiveis:
        raise FileNotFoundError("Nenhum CSV do 156 encontrado em data/bronze/156/.")

    anos = list(disponiveis.keys())
    alvo = (ano or anos[0]).strip().lower()

    if alvo == "todos":
        arquivos = [disponiveis[a] for a in anos]
    elif alvo in disponiveis:
        arquivos = [disponiveis[alvo]]
    else:
        raise ValueError(f"Período '{ano}' não encontrado. Disponíveis: {', '.join(anos)}.")

    carimbo = tuple((str(p), p.stat().st_mtime_ns, p.stat().st_size) for p in arquivos)

    with _TRAVA_CACHE:
        em_cache = _CACHE.get(alvo)
        if em_cache and em_cache[0] == carimbo:
            return em_cache[1]

        validos, geojson = _processar_arquivos(arquivos)
        resposta = {
            "ano": alvo,
            "anos_disponiveis": anos,
            "chamados_validos": validos,
            "total_focos": len(geojson["features"]),
            "geojson": geojson,
        }
        _CACHE[alvo] = (carimbo, resposta)
        return resposta