window.App = window.App || {};

window.App.tema = (function () {
  const CHAVE = 'tema';
  const raiz = document.documentElement;

  function obterSalvo() {
    try {
      const valor = localStorage.getItem(CHAVE);
      return valor === 'light' || valor === 'dark' ? valor : null;
    } catch (e) {
      return null;
    }
  }

  function preferidoDoSistema() {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  function temaAtual() {
    return obterSalvo() || preferidoDoSistema();
  }

  function atualizarControles(tema) {
    document.querySelectorAll('[data-alternar-tema]').forEach((btn) => {
      btn.dataset.tema = tema;
      btn.setAttribute('aria-pressed', String(tema === 'dark'));
      btn.setAttribute(
        'title',
        tema === 'dark' ? 'Tema escuro (clique para claro)' : 'Tema claro (clique para escuro)'
      );
    });
  }

  function aplicar(tema) {
    raiz.setAttribute('data-theme', tema);
    try {
      localStorage.setItem(CHAVE, tema);
    } catch (e) {}
    atualizarControles(tema);
  }

  function alternar() {
    aplicar(temaAtual() === 'dark' ? 'light' : 'dark');
  }

  function iniciar() {
    // Sincroniza o estado visual dos controles com o tema vigente.
    atualizarControles(temaAtual());
    document.querySelectorAll('[data-alternar-tema]').forEach((btn) => {
      btn.addEventListener('click', alternar);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciar);
  } else {
    iniciar();
  }

  return { temaAtual, aplicar, alternar };
})();
