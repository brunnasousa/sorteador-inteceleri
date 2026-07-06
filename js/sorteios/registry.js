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
    descricao: 'Sorteie um ou mais nomes de uma lista de participantes.',
    icone: '📝',
    disponivel: false,
  },
  {
    id: 'times',
    nome: 'Sorteio de Times / Grupos',
    descricao: 'Divida uma lista de participantes em grupos aleatórios.',
    icone: '👥',
    disponivel: false,
  },
  {
    id: 'rifa',
    nome: 'Rifa Online',
    descricao: 'Gere e sorteie números de rifa entre participantes.',
    icone: '🎟️',
    disponivel: false,
  },
];
