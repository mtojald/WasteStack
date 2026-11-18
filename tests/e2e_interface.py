"""Teste de ponta a ponta pela INTERFACE (Chrome sem tela) do protótipo "Recife em Dados".

Confere: o protótipo abre sem acessar a internet (React, fontes e estilos locais), sem erros de JavaScript.
v5 (padrão, "Caderno cívico"): a raiz abre o relatório com os 10 blocos; o perfil Gestor vê "Exportar relatório"
(abre a impressão do navegador) e as fontes técnicas, o Cidadão não; o índice leva ao bloco; o controle de
eficiência recalcula o valor. v2 (/recife/v2.html): login com validação e acesso de demonstração.
v1 (/recife/v1.html): navega entre as abas.
Página 2 (/recife/destino.html): abre com os blocos, filtra os destinos e esconde do cidadão o que é só do gestor.

Uso (com o servidor já rodando em outro terminal):
    python tests/e2e_interface.py http://127.0.0.1:8156

Requer `pip install playwright` e `python -m playwright install chromium` (ou WASTESTACK_CHROME com o caminho de um
Chrome/Edge instalado). Capturas e resultado em data/validacao/e2e/ (fora do Git).
"""
import json
import os
import sys
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

URL = (sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8156").rstrip("/")
OUT = Path(__file__).resolve().parents[1] / "data" / "validacao" / "e2e"
OUT.mkdir(parents=True, exist_ok=True)
log, externos, erros = [], [], []


def ok(cond, msg):
    log.append(("OK " if cond else "FALHA ") + msg)
    print(log[-1], flush=True)
    if not cond:
        raise AssertionError(msg)


def so_local(rota):
    if rota.request.url.startswith(URL):
        return rota.continue_()
    externos.append(rota.request.url)
    return rota.abort()


with sync_playwright() as p:
    chrome = os.environ.get("WASTESTACK_CHROME")
    nav = p.chromium.launch(executable_path=chrome, args=["--no-sandbox"]) if chrome else p.chromium.launch()
    page = nav.new_page(viewport={"width": 1440, "height": 900})
    page.set_default_timeout(60000)
    page.route("**/*", so_local)
    page.on("pageerror", lambda e: erros.append(str(e)))

    # 1. v5 — padrão
    page.goto(URL + "/")
    expect(page.get_by_role("heading", level=1)).to_contain_text("R$ 309,3 milhões para limpar o Recife")
    expect(page.locator("main > section")).to_have_count(10)
    ok(page.url.endswith("/recife/"), "a raiz abre o protótipo Recife em Dados (v5)")
    page.wait_for_timeout(800)
    carregadas = set(page.evaluate("[...document.fonts].filter(f => f.status === 'loaded').map(f => f.family.replace(/[\"']/g, ''))"))
    ok({"Newsreader", "Public Sans", "IBM Plex Mono"} <= carregadas, f"fontes do design carregadas localmente ({sorted(carregadas)})")
    corpo = page.inner_text("body")
    for trecho in ["61.790", "93,4%", "9.955", "R$ 309,3 mi", "Qual serviço demora mais", "Onde a cidade não é atendida",
                   "O relevo e a água mudam o problema", "Quem mais precisa é quem mais reclama", "Reciclável tem 106 locais",
                   "Até onde posso confiar", "Auditoria, design system e justificativa", "1% de 12.849 chamados", "430 a 487 km",
                   "R$ 309.330.000", "R$ 208 por morador", "O que a cidade oferece para o descarte?"]:
        ok(trecho in corpo, f"v5 mostra: {trecho}")
    ok(page.get_by_role("button", name="Exportar relatório").is_visible(), "gestor tem o botão Exportar relatório")
    ok("Fonte · notebooks" in corpo, "gestor vê as fontes técnicas")
    page.evaluate("window.print = () => { window.__impresso = true }")
    page.get_by_role("button", name="Exportar relatório").click()
    page.wait_for_timeout(300)
    ok(page.evaluate("window.__impresso === true"), "Exportar relatório abre a impressão do navegador (salvar em PDF)")
    page.screenshot(path=str(OUT / "01_v5_gestor.png"), full_page=True)
    page.get_by_role("button", name="Simular eficiência").click()
    page.wait_for_function("Math.abs(document.getElementById('orcamento').getBoundingClientRect().top - 96) < 10")
    orcamento = page.locator("#orcamento")
    for pct, valor in [("1", "R$ 3,1 mi"), ("5", "R$ 15,5 mi"), ("10", "R$ 30,9 mi"), ("15", "R$ 46,4 mi")]:
        orcamento.locator("#eff").fill(pct)
        expect(orcamento.get_by_text(valor, exact=True)).to_be_visible()
    orcamento.get_by_role("button", name="pedidos de drenagem parados").click()
    page.wait_for_function("Math.abs(document.getElementById('atendimento').getBoundingClientRect().top - 96) < 10")
    page.locator("a:visible", has_text="Território e RPAs").first.click()
    page.wait_for_function("Math.abs(document.getElementById('territorio').getBoundingClientRect().top - 96) < 10")
    ok(True, "simulador, atalhos do orçamento e índice funcionam")

    # 2. v5 — cidadão
    page.get_by_role("button", name="Cidadão").click()
    page.wait_for_timeout(500)
    corpo = page.inner_text("body")
    ok("61.790" in corpo and "Até onde posso confiar" in corpo, "cidadão vê os mesmos achados")
    ok(page.get_by_role("button", name="Exportar relatório").count() == 0, "cidadão não tem exportação")
    ok("Fonte · notebooks" not in corpo, "cidadão não vê as referências técnicas")
    page.screenshot(path=str(OUT / "02_v5_cidadao.png"), full_page=True)

    # 3. v2 — painel com login (versão de 12/11)
    page.goto(URL + "/recife/v2.html")
    page.wait_for_selector("text=Escolha seu perfil de acesso.")
    page.fill("#email", "nome@semdominio")
    page.fill("#senha", "1234")
    page.locator("form button[type=submit]").click()
    ok(page.get_by_text("Informe um e-mail válido.").is_visible(), "v2: login recusa e-mail inválido")
    page.get_by_text("Usar acesso de demonstração").click()
    page.locator("form button[type=submit]").click()
    page.wait_for_selector("text=O que os dados dizem sobre a limpeza da cidade")
    ok("Leia com cuidado" in page.inner_text("body"), "v2: painel abre com o acesso de demonstração")
    page.screenshot(path=str(OUT / "03_v2.png"))

    # 4. v1 — versão com abas
    page.goto(URL + "/recife/v1.html")
    page.wait_for_selector("text=Escolha seu perfil de acesso.")
    page.get_by_text("Usar acesso de demonstração").click()
    page.locator("form button[type=submit]").click()
    page.wait_for_selector("text=Visão geral")
    for aba, titulo in [("Território", "Território e população"), ("Central 156", "Chamados de jan/2024"), ("Água e rios", "margem de rio"),
                        ("Morros", "Morros e Defesa Civil"), ("Coleta e redes", "Coleta, redes e comunidades"), ("Descarte", "Onde descartar"),
                        ("Feiras e orçamento", "Feiras e orçamento"), ("Cobertura", "Cobertura e prioridade")]:
        page.get_by_role("button", name=aba, exact=True).first.click()
        page.wait_for_timeout(250)
        ok(titulo in page.inner_text("main"), f"v1: aba {aba}")

    # 5. Página 2 — para onde vai o lixo (dados de /api/pagina-destino, notebook 29)
    page.goto(URL + "/recife/destino.html")
    page.wait_for_selector("#destino")
    corpo = page.inner_text("main")
    ok("bairros, com" in corpo and "Fontes" in page.inner_text("body"), "página 2: abre com os blocos e as fontes")
    page.get_by_role("button", name="Não encontrado", exact=False).first.click()
    page.wait_for_timeout(250)
    ok(page.locator("text=Destino não encontrado").count() >= 1, "página 2: filtro de destino")
    ok("Sem ponto e com muito pedido" in page.inner_text("main"), "página 2: gestor vê o quadro de entulho por bairro")
    page.get_by_role("button", name="Cidadão", exact=True).click()
    page.wait_for_timeout(800)
    ok("Sem ponto e com muito pedido" not in page.inner_text("main"), "página 2: cidadão não vê comparação de entulho por bairro")
    page.screenshot(path=str(OUT / "05_pagina2.png"), full_page=True)

    ok(not externos, f"nenhum acesso à internet ({externos[:2]})")
    ok(not erros, f"sem erros de JavaScript ({erros[:2]})")
    nav.close()

Path(OUT / "resultado.json").write_text(json.dumps({"aprovado": True, "passos": log}, ensure_ascii=False, indent=1), encoding="utf-8")
print("PROTÓTIPO APROVADO")
