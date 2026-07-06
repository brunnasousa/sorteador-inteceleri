window.App = window.App || {};

window.App.share = (function () {
  function avisar(mensagem) {
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = mensagem;
    document.body.appendChild(toast);
    requestAnimationFrame(() => toast.classList.add('toast--visivel'));
    setTimeout(() => {
      toast.classList.remove('toast--visivel');
      setTimeout(() => toast.remove(), 300);
    }, 2500);
  }

  async function copyToClipboard(texto) {
    try {
      await navigator.clipboard.writeText(texto);
      avisar('Resultado copiado!');
    } catch {
      avisar('Não foi possível copiar automaticamente. Selecione e copie manualmente.');
    }
  }

  async function shareResultado({ titulo, texto }) {
    if (navigator.share) {
      try {
        await navigator.share({ title: titulo, text: texto });
      } catch {
        // usuário cancelou o compartilhamento nativo — não é um erro a tratar
      }
    } else {
      await copyToClipboard(texto);
      avisar('Compartilhamento não suportado neste navegador — resultado copiado.');
    }
  }

  // Limite de itens desenhados na imagem para manter o arquivo legível;
  // a lista completa continua disponível via copiar/compartilhar.
  const MAX_ITENS_IMAGEM = 60;

  function baixarComoImagem({ titulo, itens }) {
    const itensExibidos = itens.slice(0, MAX_ITENS_IMAGEM);
    const restantes = itens.length - itensExibidos.length;

    const colunas = 5;
    const tamanhoChip = 90;
    const espacamento = 20;
    const linhaAltura = 64;
    const largura = 720;
    const linhas = Math.ceil(itensExibidos.length / colunas);
    const altura = 170 + linhas * linhaAltura + (restantes > 0 ? 40 : 20);

    const canvas = document.createElement('canvas');
    canvas.width = largura;
    canvas.height = altura;
    const ctx = canvas.getContext('2d');

    const gradiente = ctx.createLinearGradient(0, 0, largura, altura);
    gradiente.addColorStop(0, '#4f46e5');
    gradiente.addColorStop(1, '#7c3aed');
    ctx.fillStyle = gradiente;
    ctx.fillRect(0, 0, largura, altura);

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = 'bold 30px Arial, sans-serif';
    ctx.fillText(titulo, largura / 2, 55);

    ctx.font = '15px Arial, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.fillText(new Date().toLocaleString('pt-BR'), largura / 2, 82);

    const larguraGrid = colunas * tamanhoChip + (colunas - 1) * espacamento;
    const inicioX = (largura - larguraGrid) / 2;

    itensExibidos.forEach((item, i) => {
      const linha = Math.floor(i / colunas);
      const coluna = i % colunas;
      const x = inicioX + coluna * (tamanhoChip + espacamento) + tamanhoChip / 2;
      const y = 130 + linha * linhaAltura + tamanhoChip / 2;

      ctx.beginPath();
      ctx.arc(x, y, tamanhoChip / 2 - 8, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();

      ctx.fillStyle = '#4f46e5';
      ctx.font = 'bold 22px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(item), x, y);
    });
    ctx.textBaseline = 'alphabetic';

    if (restantes > 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.font = '14px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        `+ ${restantes} número(s) adicional(is) — veja a lista completa ao copiar o resultado`,
        largura / 2,
        altura - 15
      );
    }

    canvas.toBlob((blob) => {
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'resultado-sorteio.png';
      link.click();
      URL.revokeObjectURL(url);
    });
  }

  return { copyToClipboard, shareResultado, baixarComoImagem, avisar };
})();
