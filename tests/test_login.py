"""Tela de entrada (/entrar): contas de teste com e-mail e senha, perfil Cidadão ou Gestor.

1. Cidadão cria conta e entra; a sessão abre a visão do cidadão.
2. Gestor também entra só com e-mail e senha; a visão de gestor pede login de gestor.
3. Senha errada, e-mail repetido e perfil trocado dão mensagens claras; a senha não fica guardada em texto.
4. Sair encerra a sessão.
"""
from pathlib import Path

import pytest

WEB = Path(__file__).resolve().parents[1] / "web"


def _conta(api, perfil="cidadao", email="ana@teste.com", senha="senha-de-teste", **extra):
    return api.post("/api/contas", json={"email": email, "senha": senha, "perfil": perfil, **extra})


def test_cidadao_cria_conta_e_entra(api):
    r = _conta(api, nome="Ana")
    assert r.status_code == 201, r.text
    assert r.json()["usuario"]["perfil"] == "cidadao" and r.json()["usuario"]["apelido"] == "Ana"
    r = api.post("/api/login", json={"email": "  ANA@teste.com ", "senha": "senha-de-teste", "perfil": "cidadao"})
    assert r.status_code == 200, r.text
    sessao = {"X-Sessao": r.json()["token"]}
    assert api.get("/api/eu", headers=sessao).json()["perfil"] == "cidadao"
    assert api.get("/api/dados-publicos?perfil=cidadao", headers=sessao).status_code == 200


def test_senha_guardada_so_como_hash(api):
    _conta(api)
    linha = api.servidor.E.db.um("select * from contas where email='ana@teste.com'")
    assert "senha-de-teste" not in str(linha) and len(linha["senha_hash"]) == 64


def test_erros_com_mensagem_clara(api):
    assert _conta(api, email="sem-arroba").status_code == 422
    assert _conta(api, senha="curta").status_code == 422
    assert _conta(api).status_code == 201
    assert _conta(api).status_code == 409
    r = api.post("/api/login", json={"email": "ana@teste.com", "senha": "outra-senha", "perfil": "cidadao"})
    assert r.status_code == 401 and r.json()["detail"] == "E-mail ou senha incorretos."
    r = api.post("/api/login", json={"email": "nao@existe.com", "senha": "senha-de-teste", "perfil": "cidadao"})
    assert r.status_code == 401


def test_gestor_so_com_email_e_senha_e_perfil_certo(api):
    assert _conta(api, "gestor", "chefe@teste.com").status_code == 201
    r = api.post("/api/login", json={"email": "chefe@teste.com", "senha": "senha-de-teste", "perfil": "cidadao"})
    assert r.status_code == 403 and r.json()["detail"]["perfil_da_conta"] == "gestor"
    r = api.post("/api/login", json={"email": "chefe@teste.com", "senha": "senha-de-teste", "perfil": "gestor"})
    assert r.status_code == 200 and r.json()["usuario"]["perfil"] == "gestor"


def test_visao_de_gestor_pede_login_de_gestor(api):
    assert api.get("/api/dados-publicos?perfil=gestor").status_code == 401
    assert api.get("/api/pagina-destino?perfil=gestor").status_code == 401
    cid = {"X-Sessao": _conta(api).json()["token"]}
    pub = api.get("/api/dados-publicos?perfil=cidadao").json()
    assert api.get("/api/dados-publicos?perfil=gestor", headers=cid).json() == pub, "cidadão logado continua na visão do cidadão"
    ges = api.get("/api/dados-publicos?perfil=gestor", headers=api.gestor()).json()
    assert ges != pub


def test_sair_encerra_a_sessao(api):
    sessao = {"X-Sessao": _conta(api).json()["token"]}
    assert api.get("/api/eu", headers=sessao).status_code == 200
    assert api.post("/api/sair", headers=sessao).status_code == 200
    assert api.get("/api/eu", headers=sessao).status_code == 401


def test_tela_de_entrada_servida(api):
    if not (WEB / "dist" / "index.html").exists():
        pytest.skip("front ainda não montado (rode npm run build na pasta web/)")
    assert api.get("/entrar").status_code == 200
