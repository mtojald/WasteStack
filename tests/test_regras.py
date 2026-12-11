"""Máquina de estados das regras (app/regras.py), testada sem banco nem rede.

`proximo_estado` e `gatilho_da_confirmacao` são o coração das transições do reporte. Este módulo só decide,
então dá para cobrir sucesso, recusa e exceções direto, sem subir a API.
"""
import sys
from pathlib import Path

import pytest

RAIZ = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(RAIZ))
from app import regras  # noqa: E402
from app.regras import RegraViolada  # noqa: E402


# ------------------------------------------------------------------ proximo_estado
@pytest.mark.parametrize("estado, gatilho, esperado", [
    ("recebido", "comunidade_confirma", "confirmado"),
    ("recebido", "iniciar_atendimento", "em_atendimento"),
    ("confirmado", "iniciar_atendimento", "em_atendimento"),
    ("reaberto", "iniciar_atendimento", "em_atendimento"),
    ("em_atendimento", "concluir_limpeza", "aguardando_confirmacao"),
    ("aguardando_confirmacao", "resultado_confirmado", "resolvido"),
    ("aguardando_confirmacao", "resultado_negado", "reaberto"),
    ("resolvido", "comunidade_reabre", "reaberto"),
    ("recebido", "baixa_comunidade", "resolvido"),
    ("confirmado", "baixa_comunidade", "resolvido"),
])
def test_proximo_estado_transicoes_validas(estado, gatilho, esperado):
    assert regras.proximo_estado(estado, gatilho) == esperado


@pytest.mark.parametrize("estado, gatilho", [
    ("recebido", "concluir_limpeza"),       # concluir sem iniciar
    ("em_atendimento", "iniciar_atendimento"),  # iniciar duas vezes
    ("resolvido", "iniciar_atendimento"),
    ("aguardando_confirmacao", "baixa_comunidade"),
    ("recebido", "gatilho_inexistente"),
])
def test_proximo_estado_transicao_incoerente_levanta(estado, gatilho):
    with pytest.raises(RegraViolada) as e:
        regras.proximo_estado(estado, gatilho)
    assert e.value.codigo == 409


# ------------------------------------------------------------------ gatilho_da_confirmacao
def test_resposta_invalida_e_422():
    with pytest.raises(RegraViolada) as e:
        regras.gatilho_da_confirmacao("recebido", "talvez", eh_autor=False, baixas_distintas=0)
    assert e.value.codigo == 422


def test_autor_nao_confirma_alerta_aberto():
    for estado in ("recebido", "confirmado", "reaberto"):
        with pytest.raises(RegraViolada) as e:
            regras.gatilho_da_confirmacao(estado, "ainda", eh_autor=True, baixas_distintas=0)
        assert e.value.codigo == 403


def test_terceiro_confirma_so_muda_no_recebido():
    # "ainda está aqui" de outra pessoa confirma o recebido, mas no confirmado só fica registrado
    assert regras.gatilho_da_confirmacao("recebido", "ainda", False, 0) == "comunidade_confirma"
    assert regras.gatilho_da_confirmacao("confirmado", "ainda", False, 0) is None


def test_baixa_da_comunidade_precisa_de_duas_pessoas():
    # a primeira baixa só fica registrada; a segunda (baixas anteriores = 1) encerra
    assert regras.gatilho_da_confirmacao("recebido", "limpo", False, 0) is None
    assert regras.gatilho_da_confirmacao("recebido", "nao_encontrei", False, 0) is None
    assert regras.gatilho_da_confirmacao("confirmado", "limpo", False, 1) == "baixa_comunidade"
    assert regras.gatilho_da_confirmacao("recebido", "nao_encontrei", False, 1) == "baixa_comunidade"


def test_resultado_apos_conclusao():
    assert regras.gatilho_da_confirmacao("aguardando_confirmacao", "limpo", False, 0) == "resultado_confirmado"
    assert regras.gatilho_da_confirmacao("aguardando_confirmacao", "ainda", True, 0) == "resultado_negado"
    # "não encontrei" nesta etapa não tem gatilho definido
    assert regras.gatilho_da_confirmacao("aguardando_confirmacao", "nao_encontrei", False, 0) is None


def test_reabertura_de_resolvido():
    assert regras.gatilho_da_confirmacao("resolvido", "ainda", False, 0) == "comunidade_reabre"
    with pytest.raises(RegraViolada) as e:
        regras.gatilho_da_confirmacao("resolvido", "limpo", False, 0)
    assert e.value.codigo == 409


def test_em_atendimento_nao_aceita_confirmacao():
    with pytest.raises(RegraViolada) as e:
        regras.gatilho_da_confirmacao("em_atendimento", "limpo", False, 0)
    assert e.value.codigo == 409


def test_reaberto_de_terceiro_so_registra():
    assert regras.gatilho_da_confirmacao("reaberto", "ainda", eh_autor=False, baixas_distintas=0) is None


def test_estado_desconhecido_levanta():
    with pytest.raises(RegraViolada) as e:
        regras.gatilho_da_confirmacao("inexistente", "ainda", False, 0)
    assert e.value.codigo == 409


# ------------------------------------------------------------------ constantes coerentes
def test_catalogo_de_estados_e_rotulos_coerente():
    # todo estado alcançável por uma transição tem rótulo, e os volumes/categorias não estão vazios
    alcancaveis = set(regras.TRANSICOES.values()) | {"recebido"}
    assert alcancaveis <= set(regras.ROTULO_ESTADO)
    assert regras.CATEGORIAS and set(regras.VOLUMES) == {"saco", "carrinho", "cacamba"}
    assert regras.BAIXAS_PARA_ENCERRAR == 2 and regras.DEDUP_METROS > 0