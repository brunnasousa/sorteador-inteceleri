window.App = window.App || {};

// Registro central dos tipos de sorteio disponíveis. Para adicionar um novo tipo:
// 1. Crie js/sorteios/<novo-tipo>.js seguindo o padrão de numeros.js (expõe um objeto com .render(container)).
// 2. Inclua o <script> dele no index.html, antes deste arquivo.
// 3. Adicione uma entrada abaixo com disponivel: true e o render apontando para o novo módulo.
window.App.sorteios = [
  {
    id: 'numeros',
    nome: 'Sorteio de Números',
    descricao: 'Sorteie números dentro de um intervalo, com ou sem repetição.',
    icone: '🔢',
    disponivel: true,
    render: (container) => App.sorteioNumeros.render(container),
  },
  {
    id: 'nomes',
    nome: 'Sorteio de Nomes',
    descricao: 'Cole uma lista de nomes e sorteie participantes de forma rápida.',
    icone: '📝',
    disponivel: true,
    render: (container) => App.sorteioNomes.render(container),
  },
];
