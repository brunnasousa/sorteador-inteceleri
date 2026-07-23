window.App = window.App || {};

// Importação de participantes a partir do link de uma planilha (Google Sheets
// ou um link direto de CSV). Como o app roda inteiramente no navegador, sem
// backend, só é possível acessar planilhas cujo link já permita leitura
// (compartilhadas como "qualquer pessoa com o link pode visualizar"); links
// que exigem login retornam uma página HTML de autenticação em vez do CSV,
// o que é detectado e tratado como falha de acesso.
window.App.planilha = (function () {
  const ERRO_ACESSO =
    'Não foi possível acessar a planilha. Verifique se o link está correto e se a visualização está liberada.';
  const ERRO_SEM_COLUNA = 'Nenhuma coluna com nomes foi encontrada.';
  const ERRO_SEM_NOMES = 'A planilha não possui nomes preenchidos.';

  // Títulos de coluna aceitos, já normalizados (sem acento, minúsculo, sem espaços/pontuação).
  const TITULOS_COLUNA_NOME = [
    'nome',
    'nomecompleto',
    'nomeesobrenome',
    'nomedoparticipante',
    'nomedoaluno',
    'nomedoestudante',
    'participante',
    'participantes',
    'aluno',
    'aluna',
    'funcionario',
    'funcionaria',
  ];

  const MAPA_ACENTOS = {
    'á': 'a', 'à': 'a', 'ã': 'a', 'â': 'a', 'ä': 'a',
    'é': 'e', 'è': 'e', 'ê': 'e', 'ë': 'e',
    'í': 'i', 'ì': 'i', 'î': 'i', 'ï': 'i',
    'ó': 'o', 'ò': 'o', 'õ': 'o', 'ô': 'o', 'ö': 'o',
    'ú': 'u', 'ù': 'u', 'û': 'u', 'ü': 'u',
    'ç': 'c', 'ñ': 'n',
  };

  function removerAcentos(texto) {
    return texto.replace(/[áàãâäéèêëíìîïóòõôöúùûüçñ]/g, (letra) => MAPA_ACENTOS[letra] || letra);
  }

  function normalizarTitulo(texto) {
    return removerAcentos((texto || '').toLowerCase()).replace(/[^a-z0-9]/g, '');
  }

  // Heurística para a coluna de nomes quando o título não bate com os conhecidos:
  // exclui valores com "cara" de e-mail, telefone, CPF, data, hora ou id numérico.
  function pareceNome(valor) {
    if (!valor) return false;
    if (valor.includes('@')) return false;
    if (/^\d+$/.test(valor)) return false;
    if (/^[\d\s+().-]{6,}$/.test(valor)) return false;
    if (/^\d{1,4}[/-]\d{1,2}([/-]\d{1,4})?$/.test(valor)) return false;
    if (/^\d{1,2}:\d{2}(:\d{2})?$/.test(valor)) return false;
    return /^[a-zà-öø-ÿ' -]{2,}$/i.test(valor);
  }

  function encontrarColunaDeNomes(cabecalho, linhasDados) {
    const cabecalhoNormalizado = cabecalho.map(normalizarTitulo);

    for (let i = 0; i < cabecalhoNormalizado.length; i++) {
      if (TITULOS_COLUNA_NOME.includes(cabecalhoNormalizado[i])) {
        return i;
      }
    }

    let melhorIndice = -1;
    let melhorPontuacao = 0;

    for (let i = 0; i < cabecalho.length; i++) {
      const valores = linhasDados.map((linha) => (linha[i] || '').trim()).filter(Boolean);
      if (valores.length === 0) continue;

      const pontuacao = valores.filter(pareceNome).length;
      if (pontuacao > melhorPontuacao) {
        melhorPontuacao = pontuacao;
        melhorIndice = i;
      }
    }

    return melhorIndice;
  }

  // Parser simples de CSV (RFC 4180): lida com campos entre aspas contendo
  // vírgulas ou quebras de linha, e aspas duplas escapadas ("").
  function parseCsv(texto) {
    const linhas = [];
    let campo = '';
    let linhaAtual = [];
    let dentroAspas = false;

    for (let i = 0; i < texto.length; i++) {
      const char = texto[i];

      if (dentroAspas) {
        if (char === '"' && texto[i + 1] === '"') {
          campo += '"';
          i++;
        } else if (char === '"') {
          dentroAspas = false;
        } else {
          campo += char;
        }
        continue;
      }

      if (char === '"') {
        dentroAspas = true;
      } else if (char === ',') {
        linhaAtual.push(campo);
        campo = '';
      } else if (char === '\r') {
        // ignorado; a quebra de linha real é tratada no \n
      } else if (char === '\n') {
        linhaAtual.push(campo);
        linhas.push(linhaAtual);
        campo = '';
        linhaAtual = [];
      } else {
        campo += char;
      }
    }

    if (campo !== '' || linhaAtual.length > 0) {
      linhaAtual.push(campo);
      linhas.push(linhaAtual);
    }

    return linhas.filter((linha) => linha.some((celula) => celula.trim() !== ''));
  }

  // Links do Google Sheets são convertidos para o endpoint gviz/tq, que expõe
  // a planilha como CSV e permite leitura entre origens (CORS) para planilhas
  // com o link liberado — diferente do endpoint padrão de exportação, que exige
  // uma sessão autenticada. Qualquer outro link é tratado como CSV direto.
  function construirUrlCsv(link) {
    const linkLimpo = link.trim();
    const idMatch = linkLimpo.match(/docs\.google\.com\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);

    if (idMatch) {
      const gidMatch = linkLimpo.match(/[?#&]gid=(\d+)/);
      const gid = gidMatch ? gidMatch[1] : '0';
      return `https://docs.google.com/spreadsheets/d/${idMatch[1]}/gviz/tq?tqx=out:csv&gid=${gid}`;
    }

    return linkLimpo;
  }

  async function importarPlanilha(link) {
    const urlCsv = construirUrlCsv(link);
    let resposta;

    try {
      resposta = await fetch(urlCsv, { credentials: 'omit', redirect: 'follow' });
    } catch (erro) {
      throw new Error(ERRO_ACESSO);
    }

    if (!resposta.ok) {
      throw new Error(ERRO_ACESSO);
    }

    const texto = await resposta.text();
    const contentType = resposta.headers.get('content-type') || '';

    // Planilhas privadas (que exigem login) respondem com uma página HTML de
    // autenticação em vez do CSV — tratamos isso como falha de acesso.
    if (contentType.includes('text/html') || /^\s*<(!doctype|html)/i.test(texto)) {
      throw new Error(ERRO_ACESSO);
    }

    const linhas = parseCsv(texto);
    if (linhas.length === 0) {
      throw new Error(ERRO_SEM_NOMES);
    }

    const [cabecalho, ...linhasDados] = linhas;
    const indiceColuna = encontrarColunaDeNomes(cabecalho, linhasDados);

    if (indiceColuna === -1) {
      throw new Error(ERRO_SEM_COLUNA);
    }

    const nomes = linhasDados
      .map((linha) => (linha[indiceColuna] || '').trim())
      .filter(Boolean);

    if (nomes.length === 0) {
      throw new Error(ERRO_SEM_NOMES);
    }

    return nomes;
  }

  return { importarPlanilha };
})();
