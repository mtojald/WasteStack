"""Teste de ponta a ponta pela INTERFACE (Chrome sem tela) do WasteStack.

Confere, sem acesso à internet e sem erros de JavaScript:
0. Tela de entrada (/entrar): sem login, as páginas mandam para ela; cria conta de cidadão e de gestor (só e-mail e
   senha), entra, sai e cai na página do perfil certo.
1. Front "Recife em Dados" (raiz /, pasta web/): monta a página só com /api/dados-publicos (o teste troca um número
   na resposta da API e confere que a tela muda), 10 blocos, fontes locais, perfil Gestor com "Exportar relatório"
   e fontes técnicas, perfil Cidadão sem elas, simulador de eficiência, índice e mapa por RPA com troca de medida.
2. Protótipos do Claude Design (histórico): /recife/ (v5), /recife/v2.html (login) e /recife/v1.html (abas).
3. Página 2 (/recife/destino.html): blocos, filtro de destino e o que é só do gestor.

Uso (com o servidor já rodando em outro terminal e o front montado com "npm run build" na pasta web/):
    python tests/e2e_interface.py http://127.0.0.1:8156

Requer `pip install playwright` e `python -m playwright install chromium` (ou WASTESTACK_CHROME com o caminho de um
Chrome/Edge instalado). Capturas e resultado em data/validacao/e2e/ (fora do Git).
"""
import json
import os
import sys
import time
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

URL = (sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8156").rstrip("/")
OUT = Path(__file__).resolve().parents[1] / "data" / "validacao" / "e2e"
OUT.mkdir(parents=True, exist_ok=True)
log, externos, erros = [], [], []
SENHA, MARCA = "senha-de-teste", str(int(time.time()))
NOME = {"cidadao": "cidadão", "gestor": "gestor"}


def ok(cond, msg):
    log.append(("OK " if cond else "FALHA ") + msg)
    print(log[-1], flush=True)
    if not cond:
        raise AssertionError(msg)


def email(perfil):
    return f"{perfil}-{MARCA}@teste.com"


def criar_conta(page, perfil):
    page.goto(URL + "/entrar")
    page.get_by_role("button", name="Criar conta de teste").click()
    page.get_by_label("Gestor" if perfil == "gestor" else "Cidadão").check()
    page.get_by_label("E-mail").fill(email(perfil))
    page.get_by_label("Senha", exact=True).fill(SENHA)
    page.get_by_role("button", name=f"Criar conta de {NOME[perfil]}").click()
    page.wait_for_selector(".usuario-selo")


def entrar(page, perfil):
    page.get_by_role("button", name="Sair").click()
    page.wait_for_selector("text=Ainda não tem conta?")
    page.get_by_label("Gestor" if perfil == "gestor" else "Cidadão").check()
    page.get_by_label("E-mail").fill(email(perfil))
    page.get_by_label("Senha", exact=True).fill(SENHA)
    page.get_by_role("button", name=f"Entrar como {NOME[perfil]}").click()
    page.wait_for_selector(".usuario-selo")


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

    # 1. Front Recife em Dados (raiz): tudo vem da API
    pedidos_api = []
    page.on("request", lambda r: pedidos_api.append(r.url) if "/api/dados-publicos" in r.url else None)
    page.goto(URL + "/destino")
    expect(page.get_by_role("heading", level=1)).to_have_text("Entrar")
    ok("/entrar?volta=%2Fdestino" in page.url, "sem login, a página manda para a tela de entrada")
    page.get_by_role("button", name="Entrar como cidadão").click()
    ok(page.get_by_text("Digite um e-mail válido").is_visible(), "entrada recusa e-mail vazio")
    page.screenshot(path=str(OUT / "00_entrar.png"))
    criar_conta(page, "cidadao")
    page.goto(URL + "/")
    expect(page.get_by_role("heading", level=1)).to_contain_text("previstos para a limpeza do Recife")
    expect(page.locator("#territorio")).to_have_count(1)
    ok(any("perfil=cidadao" in u for u in pedidos_api), "abertura consulta os dados públicos")
    ok(page.locator(".seletor").count() == 0, "não há troca de perfil dentro da página")
    page.get_by_role("button", name="Sair").click()
    criar_conta(page, "gestor")
    ok(page.locator(".usuario-selo").inner_text().lower() == "gestor", "conta de gestor abre a página do gestor")
    expect(page.locator("#apendice")).to_be_attached()
    page.evaluate("window.print = () => { window.__impresso = true }")
    page.get_by_role("button", name="Imprimir").click()
    ok(page.evaluate("window.__impresso === true"), "imprimir abre o diálogo do navegador")
    page.locator(".capitulos a[href='#orcamento']").click()
    orcamento = page.locator("#orcamento")
    orcamento.locator("#eficiencia").fill("10")
    expect(orcamento.get_by_text("R$ 30,9 mi", exact=True)).to_be_visible()
    territorio = page.locator("#territorio")
    expect(territorio.locator("path.mapa-rpa")).to_have_count(6)
    territorio.get_by_role("button", name="Pedidos localizados", exact=True).click()
    ok("2.521" in territorio.inner_text(), "a medida do mapa acompanha a seleção")
    # 1b. Prova de que não há número fixo: a mesma página com um valor trocado na resposta da API
    def api_trocada(rota):
        resposta = rota.fetch()
        dados = resposta.json()
        dados["temas"]["orcamento"]["limpeza_valor"] = 400_000_000
        dados["temas"]["central156"]["recorte"] = 70_000
        rota.fulfill(response=resposta, json=dados)
    page.route("**/api/dados-publicos*", api_trocada)
    page.goto(URL + "/")
    expect(page.get_by_role("heading", level=1)).to_contain_text("R$ 400,0 milhões previstos")
    corpo = page.inner_text("body")
    ok("R$ 400.000.000" in corpo and "70.000" in corpo and "R$ 309,3" not in corpo,
       "com a API alterada, a página mostra os números novos (nada fixo no front)")
    page.unroute("**/api/dados-publicos*", api_trocada)

    # 2. Front — cidadão
    page.goto(URL + "/")
    page.wait_for_selector("#pulso")
    entrar(page, "cidadao")
    page.wait_for_selector("#pulso")
    corpo = page.inner_text("body")
    ok("61.790" in corpo and "Até onde posso confiar" in corpo, "cidadão vê os mesmos achados")
    ok(page.get_by_role("button", name="Imprimir").count() == 0, "cidadão não tem exportação")
    ok("Fonte · " not in corpo and "NOTEBOOKS" not in corpo.upper().split("APÊNDICE")[0], "cidadão não vê as referências técnicas")
    page.screenshot(path=str(OUT / "02_front_cidadao.png"), full_page=True)

    # 2b. Protótipo v5 do Claude Design (histórico, números fixos no HTML)
    page.goto(URL + "/recife/")
    expect(page.get_by_role("heading", level=1)).to_contain_text("R$ 309,3 milhões para limpar o Recife")
    ok(True, "protótipo v5 continua em /recife/ como referência")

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
    page.wait_for_selector("#buscar")
    page.get_by_label("Tipo de resíduo").select_option(label="Óleo de cozinha")
    expect(page.locator("#buscar summary")).to_contain_text("locais cadastrados")
    page.locator("#buscar summary").click()
    expect(page.locator("#buscar article").first).to_be_visible()
    page.get_by_label("Situação do destino").select_option("nao_encontrado")
    page.locator("#caminho summary").first.click()
    expect(page.locator("#caminho")).to_contain_text("Não encontrado")
    entrar(page, "gestor")
    page.goto(URL + "/destino")
    expect(page.get_by_text("Referência técnica", exact=True)).to_be_visible()
    entrar(page, "cidadao")
    page.goto(URL + "/destino")
    expect(page.locator("#mapa")).to_be_attached()
    expect(page.get_by_text("Referência técnica", exact=True)).to_have_count(0)
    page.set_viewport_size({"width": 390, "height": 840})
    ok(page.evaluate("document.documentElement.scrollWidth <= innerWidth"), "descarte cabe na tela de celular")
    ok(not externos, f"nenhum acesso à internet ({externos[:2]})")
    ok(not erros, f"sem erros de JavaScript ({erros[:2]})")
    nav.close()

Path(OUT / "resultado.json").write_text(json.dumps({"aprovado": True, "passos": log}, ensure_ascii=False, indent=1), encoding="utf-8")
print("INTERFACE APROVADA")
