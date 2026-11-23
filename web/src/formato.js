// Formatação no padrão brasileiro. Toda a página passa por aqui: os números chegam crus da API.

export const br = (n, casas = 0) =>
  Number(n).toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });

export const pct = (n, casas = 1) => `${br(n, casas)}%`;

// valor em reais -> milhões com uma casa ("R$ … mi")
export const milhoes = (valor, casas = 1) => br(valor / 1e6, casas);

// "2026-06-19" -> "19/06/2026"
export const dataCurta = (iso) => {
  const [a, m, d] = String(iso).slice(0, 10).split('-');
  return `${d}/${m}/${a}`;
};

// Data e hora de geração do resumo (UTC) mostradas no fuso do Recife.
export const dataGeracao = (iso) =>
  new Date(iso).toLocaleDateString('pt-BR', { timeZone: 'America/Recife' });

// Fração simples mais próxima de uma porcentagem: 75% -> {a: 3, b: 4}; 70% -> {a: 7, b: 10}.
// Em empate, vence o menor denominador (mais fácil de ler).
export function fracao(porcento) {
  const p = porcento / 100;
  let melhor = { a: 1, b: 2, erro: Infinity };
  for (const b of [2, 3, 4, 5, 10]) {
    for (let a = 1; a < b; a += 1) {
      const erro = Math.abs(a / b - p);
      if (erro < melhor.erro - 1e-9) melhor = { a, b, erro };
    }
  }
  return melhor;
}
export const umEmCada = (porcento) => { const f = fracao(porcento); return `${f.a} em cada ${f.b}`; };
export const fracaoBarra = (porcento) => { const f = fracao(porcento); return `${f.a}/${f.b}`; };

// ["a"] -> "a"; ["a", "b"] -> "a e b"; ["a", "b", "c"] -> "a, b e c"
export const juntar = (itens) =>
  itens.length <= 1 ? (itens[0] ?? '') : `${itens.slice(0, -1).join(', ')} e ${itens[itens.length - 1]}`;

// [4, 5, 6] -> "RPAs 4 a 6"; [1, 4] -> "RPAs 1 e 4"; [3] -> "RPA 3"
export function rpas(numeros) {
  const n = [...numeros].sort((x, y) => x - y);
  if (n.length === 1) return `RPA ${n[0]}`;
  const seguidas = n.every((v, i) => i === 0 || v === n[i - 1] + 1);
  return seguidas && n.length > 2 ? `RPAs ${n[0]} a ${n[n.length - 1]}` : `RPAs ${juntar(n.map(String))}`;
}

export const maiuscula = (texto) => texto.charAt(0).toUpperCase() + texto.slice(1);
