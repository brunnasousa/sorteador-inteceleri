window.App = window.App || {};

window.App.sorteioNomes = (function () {
  function esperar(ms) {
    return new Promise((resolver) => setTimeout(resolver, ms));
  }

  function escaparHtml(texto) {
    const div = document.createElement('div');
    div.textContent = texto;
    return div.innerHTML;
  }

  // Um nome por linha; remove linhas vazias, espaços extras e duplicados
  // (comparados sem diferenciar maiúsculas/minúsculas, mantendo a primeira grafia encontrada).
  function processarListaNomes(texto) {
    const vistos = new Set();
    const nomes = [];
    texto.split('\n').forEach((linha) => {
      const nome = linha.trim();
      if (!nome) return;
      const chave = nome.toLowerCase();
      if (vistos.has(chave)) return;
      vistos.add(chave);
      nomes.push(nome);
    });
    return nomes;
  }

  function render(container) {
    container.innerHTML = `
      <a href="#/" class="link-voltar">← Voltar</a>
      <h1 class="titulo-sorteio">📝 Sorteio de Nomes</h1>
      <p class="descricao-sorteio">Cole ou digite a lista de participantes e sorteie um ou mais nomes.</p>
      <div class="cabecalho-pagina">
        ${App.marca.renderLogo()}
      </div>

      <div class="layout-sorteio">
        <dialog id="painel-config-nomes" class="painel-config" open>
          <button type="button" class="botao-fechar-config" id="btn-fechar-config-nomes" aria-label="Fechar configurações">✕</button>
          <form id="form-nomes" class="form-sorteio" novalidate>
            <div class="campo">
              <label for="lista-nomes">Lista de nomes</label>
              <textarea id="lista-nomes" rows="8" placeholder="Digite um nome por linha" required></textarea>
            </div>

            <div class="campo">
              <label for="quantidade-nomes">Quantidade de nomes a sortear</label>
              <input type="number" id="quantidade-nomes" min="1" value="1" required inputmode="numeric">
            </div>

            <label class="campo-toggle">
              <span class="campo-toggle__texto">
                <span class="campo-toggle__titulo">Permitir nomes repetidos</span>
              </span>
              <span class="toggle-switch">
                <input type="checkbox" id="permite-repeticao-nomes" class="toggle-switch__input">
                <span class="toggle-switch__trilho"><span class="toggle-switch__bolinha"></span></span>
              </span>
            </label>

            <label class="campo-toggle">
              <span class="campo-toggle__texto">
                <span class="campo-toggle__titulo">Ativar modo suspense</span>
                <span class="campo-toggle__ajuda">Faz uma contagem regressiva antes de revelar cada nome</span>
              </span>
              <span class="toggle-switch">
                <input type="checkbox" id="modo-suspense-nomes" class="toggle-switch__input">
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

      <button type="button" class="botao-config-flutuante" id="btn-abrir-config-nomes" hidden aria-label="Abrir configurações do sorteio">⚙️</button>
    `;

    const form = container.querySelector('#form-nomes');
    const errosEl = container.querySelector('#erros');
    const resultadoEl = container.querySelector('#resultado');
    const painelConfig = container.querySelector('#painel-config-nomes');
    const btnAbrirConfig = container.querySelector('#btn-abrir-config-nomes');
    const btnFecharConfig = container.querySelector('#btn-fechar-config-nomes');

    btnAbrirConfig.addEventListener('click', () => {
      painelConfig.showModal();
    });

    btnFecharConfig.addEventListener('click', () => {
      painelConfig.close();
    });

    form.addEventListener('submit', (evento) => {
      evento.preventDefault();

      const nomes = processarListaNomes(form['lista-nomes'].value);
      const quantidade = Number(form['quantidade-nomes'].value);
      const permiteRepeticao = form['permite-repeticao-nomes'].checked;
      const suspenseAtivo = form['modo-suspense-nomes'].checked;

      const erros = App.validate.validarSorteioNomes({ nomes, quantidade, permiteRepeticao });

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
      // apenas a exibição na tela acontece aos poucos, conforme o usuário revela cada nome.
      const nomesSorteados = App.random.sortearItens(nomes, quantidade, permiteRepeticao);

      iniciarRevelacao(resultadoEl, nomesSorteados, suspenseAtivo, painelConfig, btnAbrirConfig);
    });
  }

  function iniciarRevelacao(resultadoEl, itensSorteados, suspenseAtivo, painelConfig, btnAbrirConfig) {
    const estado = {
      itens: itensSorteados,
      revelados: [],
      suspense: suspenseAtivo,
      processando: false,
    };

    // Token de identidade: se o resultado for reiniciado ou um novo sorteio começar,
    // resultadoEl._sorteioAtual deixa de apontar para este estado, e qualquer revelação
    // em andamento (parada no meio de uma contagem regressiva) sabe que deve parar.
    resultadoEl._sorteioAtual = estado;

    resultadoEl.hidden = false;
    resultadoEl.innerHTML = `
      <h2>Resultado</h2>
      <button type="button" class="botao-reiniciar" id="btn-reiniciar">🔄 Reiniciar sorteio</button>
      <p class="progresso-revelacao" id="progresso"></p>
      <div class="palco-revelacao" id="palco"></div>
      <div class="chips-resultado" id="chips-revelados"></div>
      <div class="acoes-revelacao" id="acoes-revelacao"></div>
    `;

    resultadoEl.querySelector('#btn-reiniciar').addEventListener('click', () => {
      resultadoEl._sorteioAtual = null;
      resultadoEl.hidden = true;
      resultadoEl.innerHTML = '';

      // Volta ao estado inicial: painel de configurações centralizado na tela
      // novamente, e o botão de engrenagem some até um novo sorteio começar.
      btnAbrirConfig.hidden = true;
      painelConfig.show();
    });

    atualizarProgresso(resultadoEl, estado);
    revelarProximo(resultadoEl, estado);
  }

  async function revelarProximo(resultadoEl, estado) {
    if (resultadoEl._sorteioAtual !== estado) return;
    if (estado.processando || estado.revelados.length >= estado.itens.length) return;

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

    const proximoNome = estado.itens[estado.revelados.length];
    estado.revelados.push(proximoNome);

    palco.innerHTML = `<div class="nome-revelado nome-revelado--entrando">${escaparHtml(proximoNome)}</div>`;
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const el = palco.querySelector('.nome-revelado');
        if (el) el.classList.remove('nome-revelado--entrando');
      });
    });

    atualizarListaRevelados(resultadoEl, estado);
    atualizarProgresso(resultadoEl, estado);

    estado.processando = false;

    if (estado.revelados.length >= estado.itens.length) {
      finalizarRevelacao(resultadoEl, estado);
    } else {
      atualizarBotao(resultadoEl, estado);
    }
  }

  function atualizarProgresso(resultadoEl, estado) {
    const el = resultadoEl.querySelector('#progresso');
    el.textContent = `${estado.revelados.length} de ${estado.itens.length} nomes revelados`;
  }

  function atualizarListaRevelados(resultadoEl, estado) {
    const chipsEl = resultadoEl.querySelector('#chips-revelados');
    chipsEl.innerHTML = estado.revelados
      .map((nome, i) => {
        const ehUltimo = i === estado.revelados.length - 1;
        return `<span class="chip ${ehUltimo ? 'chip--nova' : ''}">${escaparHtml(nome)}</span>`;
      })
      .join('');
  }

  function atualizarBotao(resultadoEl, estado) {
    const acoesEl = resultadoEl.querySelector('#acoes-revelacao');
    const restam = estado.itens.length - estado.revelados.length;

    acoesEl.innerHTML = `
      <button type="button" class="botao-primario" id="btn-revelar" ${estado.processando ? 'disabled' : ''}>
        ${estado.processando ? 'Revelando...' : `Revelar próximo nome (${restam} restante${restam > 1 ? 's' : ''})`}
      </button>
    `;

    const botao = acoesEl.querySelector('#btn-revelar');
    if (botao && !estado.processando) {
      botao.addEventListener('click', () => revelarProximo(resultadoEl, estado));
    }
  }

  function finalizarRevelacao(resultadoEl, estado) {
    const acoesEl = resultadoEl.querySelector('#acoes-revelacao');
    const texto = `Resultado do sorteio: ${estado.itens.join(', ')}`;

    acoesEl.innerHTML = `
      <p class="mensagem-concluido">🎉 Sorteio concluído!</p>
      <div class="acoes-resultado">
        <button class="botao-secundario" data-acao="copiar">Copiar</button>
        <button class="botao-secundario" data-acao="compartilhar">Compartilhar</button>
      </div>
    `;

    acoesEl.querySelector('[data-acao="copiar"]').addEventListener('click', () => {
      App.share.copyToClipboard(texto);
    });

    acoesEl.querySelector('[data-acao="compartilhar"]').addEventListener('click', () => {
      App.share.shareResultado({ titulo: 'Resultado do sorteio', texto });
    });
  }

  return { render };
})();
