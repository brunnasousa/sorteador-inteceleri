window.App = window.App || {};

window.App.random = (function () {
  function randomInt(min, max) {
    const range = max - min + 1;
    if (range <= 0) throw new Error('Intervalo inválido para sorteio.');

    const maxUint32 = 0xFFFFFFFF;
    // Rejeita valores fora do maior múltiplo do intervalo para não introduzir viés de módulo.
    const limite = maxUint32 - (maxUint32 % range);
    const buffer = new Uint32Array(1);
    let valor;
    do {
      crypto.getRandomValues(buffer);
      valor = buffer[0];
    } while (valor > limite);

    return min + (valor % range);
  }

  function sortearComRepeticao(min, max, quantidade) {
    const resultado = [];
    for (let i = 0; i < quantidade; i++) {
      resultado.push(randomInt(min, max));
    }
    return resultado;
  }

  // Acima deste tamanho de intervalo não materializamos o array completo para embaralhar,
  // para não alocar dezenas de MB ao sortear poucos números em intervalos enormes.
  const LIMITE_EMBARALHAMENTO_COMPLETO = 200000;

  function sortearSemRepeticao(min, max, quantidade) {
    const tamanhoIntervalo = max - min + 1;

    if (tamanhoIntervalo <= LIMITE_EMBARALHAMENTO_COMPLETO) {
      const numeros = Array.from({ length: tamanhoIntervalo }, (_, i) => min + i);
      for (let i = numeros.length - 1; i > 0; i--) {
        const j = randomInt(0, i);
        [numeros[i], numeros[j]] = [numeros[j], numeros[i]];
      }
      return numeros.slice(0, quantidade);
    }

    const resultado = new Set();
    while (resultado.size < quantidade) {
      resultado.add(randomInt(min, max));
    }
    return Array.from(resultado);
  }

  function sortearItens(itens, quantidade, comRepeticao) {
    if (comRepeticao) {
      const resultado = [];
      for (let i = 0; i < quantidade; i++) {
        resultado.push(itens[randomInt(0, itens.length - 1)]);
      }
      return resultado;
    }

    const copia = itens.slice();
    for (let i = copia.length - 1; i > 0; i--) {
      const j = randomInt(0, i);
      [copia[i], copia[j]] = [copia[j], copia[i]];
    }
    return copia.slice(0, quantidade);
  }

  return { randomInt, sortearComRepeticao, sortearSemRepeticao, sortearItens };
})();
