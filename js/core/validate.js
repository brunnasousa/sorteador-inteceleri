window.App = window.App || {};

window.App.validate = (function () {
  function validarSorteioNumeros({ quantidade, min, max, permiteRepeticao }) {
    const erros = [];

    if (!Number.isInteger(quantidade) || quantidade < 1) {
      erros.push('A quantidade de números a sortear deve ser um número inteiro maior que zero.');
    }

    if (!Number.isInteger(min) || !Number.isInteger(max)) {
      erros.push('Os valores mínimo e máximo devem ser números inteiros.');
    } else if (min >= max) {
      erros.push('O número mínimo deve ser menor que o número máximo.');
    }

    if (erros.length === 0 && !permiteRepeticao) {
      const tamanhoIntervalo = max - min + 1;
      if (quantidade > tamanhoIntervalo) {
        erros.push(
          `Não é possível sortear ${quantidade} números sem repetição em um intervalo de ${min} a ${max} ` +
          `(apenas ${tamanhoIntervalo} números possíveis). Aumente o intervalo, reduza a quantidade ou permita repetição.`
        );
      }
    }

    return erros;
  }

  function validarSorteioNomes({ nomes, quantidade, permiteRepeticao }) {
    const erros = [];

    if (nomes.length === 0) {
      erros.push('Adicione pelo menos um nome, digitando na lista ou importando de uma planilha.');
    }

    if (!Number.isInteger(quantidade) || quantidade < 1) {
      erros.push('A quantidade de nomes a sortear deve ser um número inteiro maior que zero.');
    }

    if (erros.length === 0 && !permiteRepeticao && quantidade > nomes.length) {
      erros.push(
        `Não é possível sortear ${quantidade} nomes sem repetição com apenas ${nomes.length} nome(s) na lista. ` +
        `Reduza a quantidade, adicione mais nomes ou permita repetição.`
      );
    }

    return erros;
  }

  return { validarSorteioNumeros, validarSorteioNomes };
})();
