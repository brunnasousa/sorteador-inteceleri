window.App = window.App || {};

window.App.sorteioNumeros = (function () {
  function esperar(ms) {
    return new Promise((resolver) => setTimeout(resolver, ms));
  }

  function render(container) {
    container.innerHTML = `
      <a href="#/" class="link-voltar">← Voltar</a>
      <h1 class="titulo-sorteio">🔢 Sorteio de Números</h1>
      <p class="descricao-sorteio">Escolha quantos números sortear e o intervalo desejado.</p>
      <div class="cabecalho-pagina">
        ${App.marca.renderLogo()}
      </div>

      <div class="layout-sorteio">
        <dialog id="painel-config-numeros" class="painel-config" open>
          <button type="button" class="botao-fechar-config" id="btn-fechar-config-numeros" aria-label="Fechar configurações">✕</button>
          <form id="form-numeros" class="form-sorteio" novalidate>
            <div class="campo">
              <label for="quantidade">Quantidade de números a sortear</label>
              <input type="number" id="quantidade" min="1" value="1" required inputmode="numeric">
            </div>

            <div class="campo-grupo">
              <div class="campo">
                <label for="minimo">Número mínimo</label>
                <input type="number" id="minimo" value="1" required inputmode="numeric">
              </div>
              <div class="campo">
                <label for="maximo">Número máximo</label>
                <input type="number" id="maximo" value="60" required inputmode="numeric">
              </div>
            </div>

            <label class="campo-toggle">
              <span class="campo-toggle__texto">
                <span class="campo-toggle__titulo">Permitir números repetidos</span>
              </span>
              <span class="toggle-switch">
                <input type="checkbox" id="permite-repeticao" class="toggle-switch__input">
                <span class="toggle-switch__trilho"><span class="toggle-switch__bolinha"></span></span>
              </span>
            </label>

            <label class="campo-toggle">
              <span class="campo-toggle__texto">
                <span class="campo-toggle__titulo">Ativar modo suspense</span>
                <span class="campo-toggle__ajuda">Faz uma contagem regressiva antes de revelar cada número</span>
              </span>
              <span class="toggle-switch">
                <input type="checkbox" id="modo-suspense" class="toggle-switch__input">
                <span class="toggle-switch__trilho"><span class="toggle-switch__bolinha"></span></span>
              </span>
            </label>

            <div id="erros" class="lista-erros" hidden></div>

            <button type="submit" class="botao-primario">Sortear</button>
          </form>
        </dialog>

        <div class="coluna-resultado">
          <div id="resultado" class="resultado" hidden></div>
        </div>
      </div>

      <button type="button" class="botao-config-flutuante" id="btn-abrir-config-numeros" hidden aria-label="Abrir configurações do sorteio">⚙️</button>
    `;

    const form = container.querySelector('#form-numeros');
    const errosEl = container.querySelector('#erros');
    const resultadoEl = container.querySelector('#resultado');
    const painelConfig = container.querySelector('#painel-config-numeros');
    const btnAbrirConfig = container.querySelector('#btn-abrir-config-numeros');
    const btnFecharConfig = container.querySelector('#btn-fechar-config-numeros');

    btnAbrirConfig.addEventListener('click', () => {
      painelConfig.showModal();
    });

    btnFecharConfig.addEventListener('click', () => {
      painelConfig.close();
    });

    form.addEventListener('submit', (evento) => {
      evento.preventDefault();

      const quantidade = Number(form.quantidade.value);
      const min = Number(form.minimo.value);
      const max = Number(form.maximo.value);
      const permiteRepeticao = form['permite-repeticao'].checked;
      const suspenseAtivo = form['modo-suspense'].checked;

      const erros = App.validate.validarSorteioNumeros({ quantidade, min, max, permiteRepeticao });

      if (erros.length > 0) {
        errosEl.hidden = false;
        errosEl.innerHTML = erros.map((e) => `<p>⚠️ ${e}</p>`).join('');
        resultadoEl.hidden = true;
        return;
      }

      errosEl.hidden = true;

      // Sorteio iniciado: o painel de configurações sai do centro (fecha o dialog)
      // e o botão de engrenagem passa a permitir reabri-lo como modal.
      painelConfig.close();
      btnAbrirConfig.hidden = false;

      // O sorteio inteiro é calculado de uma vez (mesmo motor criptograficamente seguro);
      // apenas a exibição na tela acontece aos poucos, conforme o usuário revela cada número.
      const numerosSorteados = permiteRepeticao
        ? App.random.sortearComRepeticao(min, max, quantidade)
        : App.random.sortearSemRepeticao(min, max, quantidade);

      iniciarRevelacao(resultadoEl, numerosSorteados, suspenseAtivo);
    });
  }

  function iniciarRevelacao(resultadoEl, numerosSorteados, suspenseAtivo) {
    const estado = {
      numeros: numerosSorteados,
      revelados: [],
      suspense: suspenseAtivo,
      processando: false,
    };

    // Token de identidade: se um novo sorteio for iniciado (reenvio do formulário) enquanto
    // este ainda está revelando, resultadoEl._sorteioAtual passa a apontar para o novo estado,
    // e a revelação antiga (parada no meio de uma contagem regressiva) sabe que deve parar.
    resultadoEl._sorteioAtual = estado;

    resultadoEl.hidden = false;
    resultadoEl.innerHTML = `
      <h2>Resultado</h2>
      <p class="progresso-revelacao" id="progresso"></p>
      <div class="palco-revelacao" id="palco"></div>
      <div class="chips-resultado" id="chips-revelados"></div>
      <div class="acoes-revelacao" id="acoes-revelacao"></div>
    `;

    atualizarProgresso(resultadoEl, estado);
    revelarProximo(resultadoEl, estado);
  }

  async function revelarProximo(resultadoEl, estado) {
    if (resultadoEl._sorteioAtual !== estado) return;
    if (estado.processando || estado.revelados.length >= estado.numeros.length) return;

    estado.processando = true;
    atualizarBotao(resultadoEl, estado);

    const palco = resultadoEl.querySelector('#palco');

    if (estado.suspense) {
      for (const passo of ['3', '2', '1']) {
        palco.innerHTML = `
          <div class="contagem-regressiva">
            <span class="contagem-regressiva__label">Preparando revelação</span>
            <span class="contagem-regressiva__numero">${passo}</span>
          </div>
        `;
        await esperar(600);
        if (resultadoEl._sorteioAtual !== estado) return;
      }
    }

    const proximoNumero = estado.numeros[estado.revelados.length];
    estado.revelados.push(proximoNumero);

    palco.innerHTML = `<div class="numero-revelado numero-revelado--entrando">${proximoNumero}</div>`;
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const el = palco.querySelector('.numero-revelado');
        if (el) el.classList.remove('numero-revelado--entrando');
      });
    });

    atualizarListaRevelados(resultadoEl, estado);
    atualizarProgresso(resultadoEl, estado);

    estado.processando = false;

    if (estado.revelados.length >= estado.numeros.length) {
      finalizarRevelacao(resultadoEl, estado);
    } else {
      atualizarBotao(resultadoEl, estado);
    }
  }

  function atualizarProgresso(resultadoEl, estado) {
    const el = resultadoEl.querySelector('#progresso');
    el.textContent = `${estado.revelados.length} de ${estado.numeros.length} números revelados`;
  }

  function atualizarListaRevelados(resultadoEl, estado) {
    const chipsEl = resultadoEl.querySelector('#chips-revelados');
    chipsEl.innerHTML = estado.revelados
      .map((n, i) => {
        const ehUltimo = i === estado.revelados.length - 1;
        return `<span class="chip ${ehUltimo ? 'chip--nova' : ''}">${n}</span>`;
      })
      .join('');
  }

  function atualizarBotao(resultadoEl, estado) {
    const acoesEl = resultadoEl.querySelector('#acoes-revelacao');
    const restam = estado.numeros.length - estado.revelados.length;

    acoesEl.innerHTML = `
      <button type="button" class="botao-primario" id="btn-revelar" ${estado.processando ? 'disabled' : ''}>
        ${estado.processando ? 'Revelando...' : `Revelar próximo número (${restam} restante${restam > 1 ? 's' : ''})`}
      </button>
    `;

    const botao = acoesEl.querySelector('#btn-revelar');
    if (botao && !estado.processando) {
      botao.addEventListener('click', () => revelarProximo(resultadoEl, estado));
    }
  }

  function finalizarRevelacao(resultadoEl, estado) {
    const acoesEl = resultadoEl.querySelector('#acoes-revelacao');
    const texto = `Resultado do sorteio: ${estado.numeros.join(', ')}`;

    acoesEl.innerHTML = `
      <p class="mensagem-concluido">🎉 Sorteio concluído!</p>
      <div class="acoes-resultado">
        <button class="botao-secundario" data-acao="copiar">Copiar</button>
        <button class="botao-secundario" data-acao="compartilhar">Compartilhar</button>
        <button class="botao-secundario" data-acao="salvar">Salvar como imagem</button>
      </div>
    `;

    acoesEl.querySelector('[data-acao="copiar"]').addEventListener('click', () => {
      App.share.copyToClipboard(texto);
    });

    acoesEl.querySelector('[data-acao="compartilhar"]').addEventListener('click', () => {
      App.share.shareResultado({ titulo: 'Resultado do sorteio', texto });
    });

    acoesEl.querySelector('[data-acao="salvar"]').addEventListener('click', () => {
      App.share.baixarComoImagem({ titulo: 'Sorteio de Números', itens: estado.numeros.map(String) });
    });
  }

  return { render };
})();
