window.App = window.App || {};

window.App.router = (function () {
  const rotas = {};

  function registrarRota(caminho, renderizar) {
    rotas[caminho] = renderizar;
  }

  function caminhoAtual() {
    return window.location.hash.replace('#', '') || '/';
  }

  function renderizarRotaAtual() {
    const caminho = caminhoAtual();
    const renderizar = rotas[caminho] || rotas['/'];
    if (renderizar) renderizar();
  }

  function iniciar() {
    window.addEventListener('hashchange', renderizarRotaAtual);
    renderizarRotaAtual();
  }

  function navegar(caminho) {
    window.location.hash = caminho;
  }

  return { registrarRota, iniciar, navegar };
})();
