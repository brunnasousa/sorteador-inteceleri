(function () {
  const app = document.getElementById('app');

  function renderHome() {
    app.innerHTML = `
      <section class="hero">
        ${App.marca.renderLogo()}
        <span class="hero__eyebrow">Sorteios na sala de aula</span>
        <h1>Sorteador do Matematicando - Inteceleri</h1>
      </section>
      <section class="grid-sorteios">
        ${App.sorteios.map((s) => `
          <button class="card-sorteio ${s.disponivel ? '' : 'card-sorteio--em-breve'}" data-id="${s.id}" ${s.disponivel ? '' : 'disabled'}>
            <span class="card-sorteio__icone">${s.icone}</span>
            <span class="card-sorteio__nome">${s.nome}</span>
            <span class="card-sorteio__descricao">${s.descricao}</span>
            ${s.disponivel ? '' : '<span class="badge-em-breve">Em breve</span>'}
          </button>
        `).join('')}
      </section>
    `;

    app.querySelectorAll('.card-sorteio[data-id]:not([disabled])').forEach((botao) => {
      botao.addEventListener('click', () => App.router.navegar(`/sorteio/${botao.dataset.id}`));
    });
  }

  App.router.registrarRota('/', renderHome);
  App.sorteios.filter((s) => s.disponivel).forEach((s) => {
    App.router.registrarRota(`/sorteio/${s.id}`, () => s.render(app));
  });

  App.router.iniciar();
})();
