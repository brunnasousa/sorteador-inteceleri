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

  // Remove duplicados de uma lista já pronta de nomes (comparação sem diferenciar
  // maiúsculas/minúsculas e espaços extras, mantendo a primeira grafia encontrada).
  function removerDuplicados(nomes) {
    const vistos = new Set();
    const unicos = [];
    nomes.forEach((nome) => {
      const nomeLimpo = nome.trim();
      const chave = nomeLimpo.toLowerCase();
      if (!nomeLimpo || vistos.has(chave)) return;
      vistos.add(chave);
      unicos.push(nomeLimpo);
    });
    return unicos;
  }

  // Nomes digitados manualmente que não são duplicata (exata, ignorando
  // maiúsculas/minúsculas e espaços) de nenhum nome já validado da planilha.
  function encontrarNomesAdicionadosManualmente(nomesPlanilhaValidos, textoManual) {
    const vistos = new Set(nomesPlanilhaValidos.map((nome) => nome.toLowerCase()));
    const adicionados = [];
    processarListaNomes(textoManual).forEach((nome) => {
      const chave = nome.toLowerCase();
      if (vistos.has(chave)) return;
      vistos.add(chave);
      adicionados.push(nome);
    });
    return adicionados;
  }

  function combinarNomes(nomesPlanilhaValidos, textoManual) {
    return nomesPlanilhaValidos.concat(encontrarNomesAdicionadosManualmente(nomesPlanilhaValidos, textoManual));
  }

  function pluralizar(quantidade, singular, plural) {
    return quantidade === 1 ? singular : plural;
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
              <label for="link-planilha">Link da planilha</label>
              <div class="campo-linha-planilha">
                <input type="url" id="link-planilha" placeholder="Cole aqui o link da planilha (opcional)">
                <button type="button" class="botao-secundario botao-carregar-planilha" id="btn-carregar-planilha">Carregar</button>
              </div>
              <div class="status-planilha" id="status-planilha" hidden></div>
            </div>

            <div class="campo">
              <label for="lista-nomes">Lista de nomes</label>
              <textarea id="lista-nomes" rows="8" placeholder="Digite um nome por linha"></textarea>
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

            <label class="campo-toggle">
              <span class="campo-toggle__texto">
                <span class="campo-toggle__titulo">Ocultar nome até revelar</span>
                <span class="campo-toggle__ajuda">Mostra apenas o número da posição sorteada; um botão de olho revela o nome ao ser clicado</span>
              </span>
              <span class="toggle-switch">
                <input type="checkbox" id="ocultar-nome-nomes" class="toggle-switch__input">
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

      <dialog id="modal-nomes-planilha" class="modal-nomes-planilha">
        <button type="button" class="botao-fechar-modal" id="btn-fechar-modal-planilha" aria-label="Fechar">✕</button>
        <div class="modal-nomes-planilha__corpo">
          <div class="modal-planilha-resumo" id="modal-planilha-resumo"></div>

          <h2>Nomes importados da planilha</h2>
          <ul class="modal-nomes-planilha__lista" id="lista-nomes-planilha-modal"></ul>

          <h2>Nomes adicionados</h2>
          <ul class="modal-nomes-planilha__lista" id="lista-nomes-adicionados-modal"></ul>
        </div>
      </dialog>
    `;

    const form = container.querySelector('#form-nomes');
    const errosEl = container.querySelector('#erros');
    const resultadoEl = container.querySelector('#resultado');
    const painelConfig = container.querySelector('#painel-config-nomes');
    const btnAbrirConfig = container.querySelector('#btn-abrir-config-nomes');
    const btnFecharConfig = container.querySelector('#btn-fechar-config-nomes');
    const inputLinkPlanilha = container.querySelector('#link-planilha');
    const btnCarregarPlanilha = container.querySelector('#btn-carregar-planilha');
    const statusPlanilhaEl = container.querySelector('#status-planilha');
    const modalPlanilha = container.querySelector('#modal-nomes-planilha');
    const btnFecharModalPlanilha = container.querySelector('#btn-fechar-modal-planilha');

    let nomesPlanilhaAtual = []; // já sem duplicados
    let nomesPlanilhaTotalBruto = 0; // total original importado, antes de remover duplicados
    let tokenCarregamentoPlanilha = 0;

    btnAbrirConfig.addEventListener('click', () => {
      painelConfig.showModal();
    });

    btnFecharConfig.addEventListener('click', () => {
      painelConfig.close();
    });

    btnFecharModalPlanilha.addEventListener('click', () => {
      modalPlanilha.close();
    });

    function abrirModalNomesPlanilha() {
      const nomesAdicionados = encontrarNomesAdicionadosManualmente(nomesPlanilhaAtual, form['lista-nomes'].value);

      const resumoEl = container.querySelector('#modal-planilha-resumo');
      resumoEl.innerHTML = `
        <p>${nomesPlanilhaTotalBruto} ${pluralizar(nomesPlanilhaTotalBruto, 'nome carregado', 'nomes carregados')} da planilha</p>
        <p>${nomesPlanilhaAtual.length} ${pluralizar(nomesPlanilhaAtual.length, 'nome válido', 'nomes válidos')} (retirando nomes duplicados)</p>
        <p>${nomesAdicionados.length} ${pluralizar(nomesAdicionados.length, 'nome adicionado', 'nomes adicionados')} da lista de nomes</p>
      `;

      const listaPlanilhaEl = container.querySelector('#lista-nomes-planilha-modal');
      listaPlanilhaEl.innerHTML = nomesPlanilhaAtual
        .map((nome, i) => `<li>${i + 1} - ${escaparHtml(nome)}</li>`)
        .join('');

      const listaAdicionadosEl = container.querySelector('#lista-nomes-adicionados-modal');
      listaAdicionadosEl.innerHTML = nomesAdicionados.length
        ? nomesAdicionados.map((nome, i) => `<li>${i + 1} - ${escaparHtml(nome)}</li>`).join('')
        : '<li class="modal-nomes-planilha__vazio">Nenhum nome adicionado manualmente</li>';

      modalPlanilha.showModal();
    }

    async function carregarPlanilha() {
      const link = inputLinkPlanilha.value.trim();
      const token = ++tokenCarregamentoPlanilha;

      if (!link) {
        nomesPlanilhaAtual = [];
        nomesPlanilhaTotalBruto = 0;
        statusPlanilhaEl.hidden = true;
        statusPlanilhaEl.className = 'status-planilha';
        statusPlanilhaEl.innerHTML = '';
        return;
      }

      statusPlanilhaEl.hidden = false;
      statusPlanilhaEl.className = 'status-planilha';
      statusPlanilhaEl.textContent = 'Carregando planilha...';

      try {
        const nomesBrutos = await App.planilha.importarPlanilha(link);
        if (token !== tokenCarregamentoPlanilha) return;

        nomesPlanilhaTotalBruto = nomesBrutos.length;
        nomesPlanilhaAtual = removerDuplicados(nomesBrutos);

        statusPlanilhaEl.className = 'status-planilha';
        statusPlanilhaEl.innerHTML = `
          <span>${nomesPlanilhaTotalBruto} ${pluralizar(nomesPlanilhaTotalBruto, 'nome carregado', 'nomes carregados')} da planilha</span>
          <button type="button" class="status-planilha__acao" id="btn-ver-nomes-planilha">Visualizar nomes</button>
        `;
        statusPlanilhaEl.querySelector('#btn-ver-nomes-planilha').addEventListener('click', abrirModalNomesPlanilha);
      } catch (erro) {
        if (token !== tokenCarregamentoPlanilha) return;
        nomesPlanilhaAtual = [];
        nomesPlanilhaTotalBruto = 0;
        statusPlanilhaEl.className = 'status-planilha status-planilha--erro';
        statusPlanilhaEl.textContent = erro.message;
      }
    }

    inputLinkPlanilha.addEventListener('change', carregarPlanilha);
    btnCarregarPlanilha.addEventListener('click', carregarPlanilha);

    form.addEventListener('submit', (evento) => {
      evento.preventDefault();

      const nomes = combinarNomes(nomesPlanilhaAtual, form['lista-nomes'].value);
      const quantidade = Number(form['quantidade-nomes'].value);
      const permiteRepeticao = form['permite-repeticao-nomes'].checked;
      const suspenseAtivo = form['modo-suspense-nomes'].checked;
      const ocultarNomeAtivo = form['ocultar-nome-nomes'].checked;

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

      iniciarRevelacao(resultadoEl, nomesSorteados, suspenseAtivo, ocultarNomeAtivo, painelConfig, btnAbrirConfig);
    });
  }

  function iniciarRevelacao(resultadoEl, itensSorteados, suspenseAtivo, ocultarNomeAtivo, painelConfig, btnAbrirConfig) {
    const estado = {
      itens: itensSorteados,
      revelados: [],
      suspense: suspenseAtivo,
      ocultarNome: ocultarNomeAtivo,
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
    estado.revelados.push({ nome: proximoNome, mostrado: !estado.ocultarNome });

    renderizarPalco(resultadoEl, estado);

    atualizarListaRevelados(resultadoEl, estado);
    atualizarProgresso(resultadoEl, estado);

    estado.processando = false;

    if (estado.revelados.length >= estado.itens.length) {
      finalizarRevelacao(resultadoEl, estado);
    } else {
      atualizarBotao(resultadoEl, estado);
    }
  }

  // Antes de ser revelado, cada nome sorteado aparece apenas como um número
  // (a posição em que foi sorteado), com um botão de olho ao lado da caixa
  // para revelar o nome. Uma vez revelado, o nome fica visível para sempre
  // (sem opção de escondê-lo novamente).
  function renderizarPalco(resultadoEl, estado) {
    const palco = resultadoEl.querySelector('#palco');
    const item = estado.revelados[estado.revelados.length - 1];
    const numeroOrdem = estado.revelados.length;

    if (item.mostrado) {
      palco.innerHTML = `<div class="nome-revelado nome-revelado--entrando">${escaparHtml(item.nome)}</div>`;
    } else {
      palco.innerHTML = `
        <div class="palco-linha-revelacao">
          <div class="numero-revelado numero-revelado--entrando">${numeroOrdem}</div>
          <button type="button" class="botao-revelar-nome" aria-label="Revelar nome sorteado">
            <svg class="icone-olho" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8Z"></path>
              <circle cx="12" cy="12" r="3"></circle>
            </svg>
          </button>
        </div>
      `;
      palco.querySelector('.botao-revelar-nome').addEventListener('click', () => {
        item.mostrado = true;
        renderizarPalco(resultadoEl, estado);
        atualizarListaRevelados(resultadoEl, estado);
      });
    }

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        palco.querySelectorAll('.nome-revelado--entrando, .numero-revelado--entrando').forEach((el) => {
          el.classList.remove('nome-revelado--entrando', 'numero-revelado--entrando');
        });
      });
    });
  }

  function atualizarProgresso(resultadoEl, estado) {
    const el = resultadoEl.querySelector('#progresso');
    el.textContent = `${estado.revelados.length} de ${estado.itens.length} nomes revelados`;
  }

  function atualizarListaRevelados(resultadoEl, estado) {
    const chipsEl = resultadoEl.querySelector('#chips-revelados');
    chipsEl.innerHTML = estado.revelados
      .map((item, i) => {
        const ehUltimo = i === estado.revelados.length - 1;
        const texto = item.mostrado ? escaparHtml(item.nome) : `Nº ${i + 1}`;
        return `<span class="chip ${ehUltimo ? 'chip--nova' : ''}">${texto}</span>`;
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
