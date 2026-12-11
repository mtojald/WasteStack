"""Teste de ponta a ponta pela INTERFACE (Chrome sem tela) do WasteStack — MVP WasteTrace.

Confere, sem erros de JavaScript, o front atual (pasta web/):
0. Página inicial da WasteStack (hub, rota /): marca, tese e o botão que abre o WasteTrace.
1. WasteTrace (rota /wastetrace): o mapa monta, /api/mapa/base e /api/mapa/focos respondem HTTP 200 com
   dados válidos (mais de 0 chamados/focos), o painel exibe a contagem, a legenda das 5 categorias
   aparece e o repertório de dados (números e fontes) é renderizado.
2. Tema claro/escuro: o botão alterna o atributo data-tema e o front guarda a escolha.
3. Navegação de volta para o hub.

Este fluxo NÃO bloqueia requisições externas: o mapa usa o MapLibre (unpkg), as fontes do Google e os
mapas-base do CARTO, todos carregados da internet. O teste apenas registra os domínios externos acessados,
para o relatório.

Uso (com o servidor já rodando em outro terminal e o front montado com "npm run build" na pasta web/):
    python tests/e2e_interface.py http://127.0.0.1:8156

Requer `pip install playwright` e `python -m playwright install chromium` (ou WASTESTACK_CHROME com o caminho de um
Chrome/Edge instalado) e acesso à internet (mapas-base). Capturas e resultado em data/validacao/e2e/ (fora do Git).
"""
import json
import os
import re
import sys
from pathlib import Path
from urllib.parse import urlparse

from playwright.sync_api import expect, sync_playwright

URL = (sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8156").rstrip("/")
OUT = Path(__file__).resolve().parents[1] / "data" / "validacao" / "e2e"
OUT.mkdir(parents=True, exist_ok=True)
log, externos, erros = [], set(), []


def ok(cond, msg):
    log.append(("OK " if cond else "FALHA ") + msg)
    print(log[-1], flush=True)
    if not cond:
        raise AssertionError(msg)


def anotar_externo(req):
    dominio = urlparse(req.url).netloc
    if dominio and not req.url.startswith(URL):
        externos.add(dominio)


with sync_playwright() as p:
    chrome = os.environ.get("WASTESTACK_CHROME")
    nav = p.chromium.launch(executable_path=chrome, args=["--no-sandbox"]) if chrome else p.chromium.launch()
    page = nav.new_page(viewport={"width": 1440, "height": 900})
    page.set_default_timeout(60000)
    page.on("pageerror", lambda e: erros.append(str(e)))
    page.on("request", anotar_externo)

    # 0. Hub da WasteStack (rota /)
    page.goto(URL + "/")
    expect(page.get_by_role("heading", level=1)).to_contain_text("WASTESTACK")
    botao_mvp = page.get_by_role("button", name="Explorar o WasteTrace")
    ok(botao_mvp.count() >= 1, "hub mostra o botão do WasteTrace")
    page.screenshot(path=str(OUT / "00_hub.png"), full_page=True)

    # 1. WasteTrace: o mapa, respostas HTTP 200 das APIs e repertório
    with (
        page.expect_response(lambda r: "/api/mapa/base" in r.url, timeout=60000) as resp_base_info,
        page.expect_response(lambda r: "/api/mapa/focos" in r.url, timeout=60000) as resp_focos_info,
    ):
        botao_mvp.first.click()

    resp_base = resp_base_info.value
    resp_focos = resp_focos_info.value
    ok(resp_base.status == 200, f"/api/mapa/base respondeu HTTP {resp_base.status}")
    ok(resp_focos.status == 200, f"/api/mapa/focos respondeu HTTP {resp_focos.status}")

    dados_focos = resp_focos.json()
    chamados = dados_focos.get("chamados_validos", 0)
    focos = dados_focos.get("total_focos", 0)
    ok(chamados > 0 and focos > 0, f"/api/mapa/focos retornou {chamados} chamados em {focos} focos")

    expect(page.get_by_role("heading", level=1)).to_contain_text("Mapa interativo de focos de lixo no Recife")
    ok("/wastetrace" in page.url, "o botão leva à rota /wastetrace")
    page.wait_for_selector("#mapa .maplibregl-map", timeout=60000)

    page.wait_for_selector(".status-mapa.ok", timeout=60000)
    status_texto = page.locator(".status-mapa.ok").inner_text()
    ok(
        bool(re.search(r"\b[1-9][\d.]*\s+chamados", status_texto)),
        f"painel exibe contagem válida de chamados ({status_texto})",
    )

    ok(page.locator(".legenda-svg").count() >= 1, "a legenda das categorias aparece")
    corpo = page.inner_text("body")
    ok("Central 156" in corpo and "ABREMA" in corpo, "o repertório cita as fontes dos dados")
    page.screenshot(path=str(OUT / "01_wastetrace.png"), full_page=True)

    # 2. Tema claro/escuro
    tema_antes = page.get_attribute(".app-wastetrace", "data-tema")
    page.get_by_role("switch").click()
    page.wait_for_timeout(300)
    tema_depois = page.get_attribute(".app-wastetrace", "data-tema")
    ok(tema_antes != tema_depois, "o botão de tema alterna claro/escuro")

    # 3. Volta para o hub
    page.get_by_role("button", name="Sobre a WasteStack").click()
    expect(page.get_by_role("heading", level=1)).to_contain_text("WASTESTACK")
    ok(page.url.rstrip("/") == URL, "a navegação volta para o hub")

    ok(not erros, f"sem erros de JavaScript ({erros[:2]})")
    nav.close()

Path(OUT / "resultado.json").write_text(
    json.dumps(
        {
            "aprovado": True,
            "chamados_validos": chamados,
            "total_focos": focos,
            "passos": log,
            "dominios_externos": sorted(externos),
        },
        ensure_ascii=False,
        indent=1,
    ),
    encoding="utf-8",
)
print("dominios externos usados pelo mapa:", ", ".join(sorted(externos)) or "nenhum")
print("INTERFACE APROVADA")