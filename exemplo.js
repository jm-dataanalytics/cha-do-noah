// O EXEMPLO DE COMO PREENCHER (jm, 29/11/2026: "facilitar a identificação da onde as pessoas precisam clicar",
// "tipo um cartão exemplo ao lado"). Um cartãozinho com o formulário de mentirinha e os lugares de tocar em
// vermelho, numerados. Ele só aparece no computador (1200px ou mais), ao lado do formulário, acompanhando a rolagem.
// - O próximo passo a fazer ganha um "toque aqui 👇" (no computador, "clique aqui") e fica com o vermelho mais forte.
// - Tocar num passo leva até o lugar de verdade, que pisca em vermelho com um balãozinho "É aqui!" em cima.
// - O que a pessoa já preencheu vira um ✓ verdinho.
// No celular e no tablet (jm, 12/12: "deixe a tela bem menos poluída") o cartão não aparece: ele repetia o formulário
// inteiro antes do formulário de verdade. No lugar dele, os próprios campos ganham os números (1 a 4), que viram ✓
// quando a pessoa preenche; o próximo fica pulsando de leve. No computador os números ficam também, iguais aos do
// cartão. Não muda nada do que a pessoa preenche: só mostra o caminho. Os textos ficam em CHA.exemplo.
(() => {
  const E = CHA.exemplo;
  const form = document.getElementById("form");
  const fala = document.querySelector(".fala-do-noah");
  const painel = document.querySelector(".painel");
  if (!E || !form || !fala || !painel) return;

  const $ = (seletor) => document.querySelector(seletor);
  function criar(tag, classe, texto) {
    const el = document.createElement(tag);
    if (classe) el.className = classe;
    if (texto != null) el.textContent = texto;
    return el;
  }
  const maiuscula = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  // no computador (com mouse) é "clique"; no celular, "toque"
  const comMouse = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const comVerbo = (texto) => (comMouse ? texto.replace(/^Toque/, "Clique").replace(/^toque/, "clique") : texto);

  // os pedacinhos do formulário de mentirinha
  const entrada = (texto) => criar("span", "exemplo-entrada", texto);
  function chips(lista, marcado, cor) {
    const linha = criar("span", "exemplo-chips");
    for (const t of lista) {
      linha.append(criar("span", t.toLowerCase() === marcado.toLowerCase() ? `exemplo-chip marcado ${cor}` : "exemplo-chip", t));
    }
    return linha;
  }
  // o mimo, juntinho da fralda do exemplo (a pontinha embaixo do tamanho marcado). Desde 26/12 a pessoa escolhe qual:
  // no cartãozinho vai curtinho, com os 4 ("+ um mimo, se quiser: shampoo, sabonete, pomada ou lenço")
  function mimo() {
    const abertas = CHA.fraldasAbertas;
    const i = Math.max(0, abertas.findIndex((f) => f.tamanho === E.tamanho));
    const chip = criar("span", "exemplo-mimo");
    chip.style.setProperty("--seta", `${(((i + 0.5) / abertas.length) * 100).toFixed(1)}%`);
    const nomes = CHA.mimo.itens.map((m) => m.nome.toLowerCase());
    const quais = nomes.length > 1 ? `${nomes.slice(0, -1).join(", ")} ou ${nomes[nomes.length - 1]}` : nomes.join("");
    chip.append(criar("span", "exemplo-mimo-presente", "🎁"), criar("span", "exemplo-mimo-texto", `+ um mimo, se quiser: ${quais}`));
    return chip;
  }

  const chamados = [...form.querySelectorAll('input[name="chamado"]')].map((r) => r.value);
  const textoBotao = $("#gerar").textContent.trim();
  const PASSOS = [
    {
      id: "nome", rotulo: "Seu nome", mini: () => [entrada(E.nome)],
      real: () => form.querySelector('label[for="nome"]'),
      alvo: () => $("#nome"),
      feito: () => ($("#nome").value.match(/\p{L}/gu) || []).length >= 2,
    },
    {
      id: "chamado", rotulo: `Como o ${CHA.bebe} vai te chamar`, mini: () => [chips(chamados.map(maiuscula), E.chamado, "rosa")],
      real: () => $("#chamados").closest("fieldset").querySelector("legend"),
      alvo: () => form.querySelector('input[name="chamado"]:checked') || form.querySelector('input[name="chamado"]'),
      mostrar: () => $("#chamados"),
      feito: () => !!form.querySelector('input[name="chamado"]:checked'),
    },
    {
      id: "telefone", rotulo: "Seu WhatsApp", mini: () => [entrada(E.telefone)],
      real: () => form.querySelector('label[for="telefone"]'),
      alvo: () => $("#telefone"),
      feito: () => !!telefoneValido($("#telefone").value),
    },
    {
      // o mesmo título da parte das fraldas no formulário (sem o emoji do fim), pra pessoa achar fácil
      id: "fralda", rotulo: CHA.convite.tituloAjudinha.replace(/[^\p{L}\p{N}]+$/u, ""),
      // (jm, 12/12) o mimo vai junto da fralda: no exemplo também, logo embaixo dos tamanhos
      mini: () => [chips(CHA.fraldasAbertas.map((f) => f.tamanho), E.tamanho, "azul"), mimo(),
        criar("span", "exemplo-ou", "ou deixe a mamãe escolher, ou mande um pix")],
      real: () => $("#titulo-ajudinha"),
      alvo: () => $("#escolha-fralda"),
      // o "É aqui!" fica embaixo dos tamanhos, apontando pra cima (em cima deles está o texto do Noah, que no PC
      // vai até a ponta e ficaria coberto); embaixo só tem a linha do "ou"
      aqui: () => ($("#tamanhos").hidden ? $("#escolha-fralda") : $("#tamanhos")),
      aquiEmbaixo: true,
      feito: () => !!form.querySelector('input[name="tamanho"]:checked'),
    },
    {
      id: "botao", rotulo: "Pra terminar", mini: () => [criar("span", "exemplo-botao", textoBotao)],
      alvo: () => $("#gerar"),
      feito: () => false,
    },
  ];

  // o balãozinho "É aqui!" em cima do lugar de verdade (um só, que muda de lugar)
  const aqui = criar("span", "exemplo-aqui", E.aqui);
  aqui.setAttribute("aria-hidden", "true");
  let tempoAqui = 0;
  function mostrarAqui(el, embaixo) {
    clearTimeout(tempoAqui);
    aqui.classList.remove("saindo");
    aqui.classList.toggle("embaixo", !!embaixo);
    aqui.style.animation = "none"; // recomeça o pulinho se tocar de novo
    painel.append(aqui);
    const r = el.getBoundingClientRect();
    const p = painel.getBoundingClientRect();
    aqui.style.top = `${Math.round(embaixo ? r.bottom - p.top + 10 : r.top - p.top - aqui.offsetHeight - 10)}px`;
    aqui.style.right = `${Math.max(4, Math.round(p.right - r.right + 6))}px`;
    void aqui.offsetWidth;
    aqui.style.animation = "";
    tempoAqui = setTimeout(() => {
      aqui.classList.add("saindo");
      tempoAqui = setTimeout(() => aqui.remove(), 400);
    }, 3400);
  }

  // tocar no exemplo: rola até o lugar de verdade, põe o foco nele, ele pisca em vermelho e aparece o "É aqui!"
  const suave = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
  let piscando = null;
  let tempo = 0;
  function piscar(el) {
    if (piscando) piscando.classList.remove("exemplo-pisca");
    void el.offsetWidth; // recomeça a piscadinha se tocar de novo
    el.classList.add("exemplo-pisca");
    piscando = el;
    clearTimeout(tempo);
    tempo = setTimeout(() => el.classList.remove("exemplo-pisca"), 3400);
  }
  function irPara(p) {
    const foco = p.alvo();
    if (!foco) return;
    const ver = (p.mostrar && p.mostrar()) || foco;
    // o passo tocado no cartão também responde (afunda um tiquinho)
    p.li.classList.add("tocado");
    setTimeout(() => p.li.classList.remove("tocado"), 250);
    ver.scrollIntoView({ behavior: suave, block: "center" });
    try {
      foco.focus({ preventScroll: true });
    } catch (e) {
      // sem foco: tudo bem, a piscadinha mostra onde é
    }
    piscar(ver);
    mostrarAqui((p.aqui && p.aqui()) || ver, p.aquiEmbaixo);
  }

  // o cartãozinho (o CSS põe ao lado do formulário no computador e esconde no celular e no tablet)
  const trilho = criar("div", "exemplo-trilho");
  const cartao = criar("aside", "exemplo");
  cartao.id = "exemplo";
  cartao.setAttribute("aria-labelledby", "exemplo-titulo");
  const titulo = criar("h2", "exemplo-titulo", E.titulo);
  titulo.id = "exemplo-titulo";
  const dica = criar("p", "exemplo-dica", `${E.dica} `);
  dica.append(criar("strong", "exemplo-chamada", comVerbo(E.chamada)));
  cartao.append(criar("span", "exemplo-selo", E.selo), titulo, dica);
  const lista = criar("ol", "exemplo-passos");
  for (const p of PASSOS) {
    const li = criar("li", "exemplo-passo");
    li.dataset.passo = p.id;
    const botao = criar("button", "exemplo-alvo");
    botao.type = "button";
    const rotulo = criar("span", "exemplo-rotulo");
    const toque = criar("span", "exemplo-toque", comVerbo(E.toqueAqui));
    toque.setAttribute("aria-hidden", "true");
    rotulo.append(criar("span", "exemplo-rotulo-texto", p.rotulo), toque);
    const caixa = criar("span", "exemplo-caixa");
    caixa.setAttribute("aria-hidden", "true");
    caixa.append(...p.mini());
    botao.append(rotulo, caixa);
    botao.addEventListener("click", () => irPara(p));
    li.append(botao);
    lista.append(li);
    p.li = li;
    p.botao = botao;
  }
  cartao.append(lista);
  trilho.append(cartao);
  fala.after(trilho);

  // o que já foi preenchido vira ✓; o próximo passo ganha o "toque aqui" no cartão e fica pulsando no formulário;
  // com a lista das fraldas completa, o passo da fralda some (e os números andam)
  const fralda = PASSOS.find((p) => p.id === "fralda");
  const ultimo = PASSOS[PASSOS.length - 1];
  function atualizar() {
    fralda.li.hidden = $("#escolha-fralda").classList.contains("lista-completa");
    const proximo = PASSOS.find((p) => !p.li.hidden && p !== ultimo && !p.feito()) || ultimo;
    let n = 0;
    for (const p of PASSOS) {
      const feito = p.feito();
      p.li.classList.toggle("feito", feito);
      p.li.classList.toggle("proximo", p === proximo);
      if (!p.li.hidden) n += 1;
      p.botao.setAttribute("aria-label",
        `Passo ${n}: ${p.rotulo}${feito ? " (feito)" : p === proximo ? " (o próximo)" : ""}. ${comVerbo("Toque")} pra ir até lá.`);
      // o mesmo número no campo de verdade (o botão do fim não ganha número)
      const real = p.real && p.real();
      if (!real) continue;
      real.classList.toggle("passo", !p.li.hidden);
      real.dataset.passo = n;
      real.classList.toggle("passo-feito", feito);
      real.classList.toggle("passo-proximo", p === proximo);
    }
  }
  form.addEventListener("input", atualizar);
  form.addEventListener("change", atualizar);
  form.addEventListener("reset", () => setTimeout(atualizar, 0));
  // a planilha responde depois e pode apagar um tamanho que completou (ou a lista inteira)
  const observar = new MutationObserver(atualizar);
  observar.observe($("#escolha-fralda"), { attributes: true, attributeFilter: ["class"] });
  observar.observe($("#tamanhos"), { attributes: true, attributeFilter: ["class"], subtree: true });
  atualizar();
})();
