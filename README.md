# Sorteios Online

Plataforma web de sorteios, com módulos independentes por tipo de sorteio (números, nomes, times, rifa...). Roda 100% no navegador, sem backend e sem cadastro — ideal para uso público rápido.

## Como executar

Não há build nem instalação. Basta abrir `index.html` diretamente no navegador (duplo clique) ou, se preferir, servir a pasta com qualquer servidor estático (Live Server do VS Code, `npx serve`, etc.) — funciona dos dois jeitos.

## Módulos disponíveis

- **Sorteio de Números** — sorteia N números dentro de um intervalo [min, max], com ou sem repetição. O resultado é revelado um número por vez (botão "Revelar próximo número"), com "Modo suspense" opcional (contagem regressiva 3-2-1 antes de cada revelação). Implementado.
- **Sorteio de Nomes** — o usuário cola uma lista de nomes (um por linha); linhas vazias, espaços extras e duplicados são removidos automaticamente. Sorteia N nomes da lista, com ou sem repetição, com a mesma revelação progressiva e "Modo suspense" do sorteio de números, além de um botão para reiniciar o sorteio a qualquer momento. Implementado.

## Arquitetura

```
novo-sistema/
├── index.html
├── css/
│   ├── base.css          # reset, variáveis de cor/tema (claro e escuro)
│   └── components.css    # estilos de cards, formulários, botões, chips
├── js/
│   ├── core/              # utilitários reutilizáveis por qualquer módulo de sorteio
│   │   ├── random.js       # gerador de números aleatórios criptograficamente seguro
│   │   ├── validate.js      # validações de formulário
│   │   ├── share.js        # copiar, compartilhar (Web Share API) e exportar imagem
│   │   └── router.js       # roteamento client-side simples (baseado em hash)
│   ├── sorteios/
│   │   ├── registry.js     # registro central dos tipos de sorteio disponíveis
│   │   ├── numeros.js      # módulo do Sorteio de Números (form + execução + resultado)
│   │   └── nomes.js        # módulo do Sorteio de Nomes (form + execução + resultado)
│   └── app.js              # inicialização: liga o registro de sorteios ao router
└── README.md
```

### Por que sem framework/build (por enquanto)

O projeto foi desenhado para não depender de Node.js/bundler: os arquivos JS usam um padrão de namespace (`window.App.random`, `window.App.validate`, etc.) com `<script>` simples, em vez de `import`/`export` (ES modules). Módulos ES são bloqueados por CORS quando o HTML é aberto direto do disco (`file://`), então essa escolha permite abrir o site sem servidor nenhum.

Se no futuro o projeto crescer e for adotado Node.js, a migração para um bundler (ex.: Vite) é direta — a lógica já está separada por responsabilidade, só troca `window.App.x` por `import`.

### Por que a randomização usa `crypto.getRandomValues`

`Math.random()` não é adequado para sorteios que precisam de credibilidade (não é criptograficamente seguro e pode ter padrões). O motor em `js/core/random.js` usa a Web Crypto API com *rejection sampling* para eliminar viés de módulo, garantindo que todo número no intervalo tenha exatamente a mesma probabilidade de ser sorteado.

## Como adicionar um novo tipo de sorteio

1. Crie `js/sorteios/<novo-tipo>.js` seguindo o padrão de `numeros.js`: um objeto com um método `render(container)` que desenha o formulário e trata o resultado.
2. Inclua o `<script>` do novo arquivo no `index.html`, antes de `registry.js`.
3. Adicione uma entrada em `js/sorteios/registry.js` com `disponivel: true` e `render` apontando para o novo módulo.
4. Reaproveite `App.random`, `App.validate` e `App.share` sempre que possível — a lógica de aleatoriedade segura e de compartilhamento já está pronta para qualquer módulo.

## Roadmap sugerido

- Página de verificação/transparência (permitir conferir que o resultado não foi manipulado, ex. exibindo o timestamp e método de geração)
