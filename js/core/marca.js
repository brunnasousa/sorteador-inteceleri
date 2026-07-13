window.App = window.App || {};

window.App.marca = (function () {
  const LOGO_URL =
    'https://images.squarespace-cdn.com/content/v1/53aa4888e4b02e66140fa26a/1a4118a6-984b-4dde-9358-6f5bc0afe9a2/Logo+inteceleri+2025+%281%29.png';

  function renderLogo() {
    // onerror: se a imagem externa não carregar (offline/bloqueio), some sem quebrar o layout.
    return `<img class="logo-inteceleri" src="${LOGO_URL}" alt="Logo Inteceleri" loading="lazy" decoding="async" onerror="this.style.display='none'">`;
  }

  return { renderLogo };
})();
