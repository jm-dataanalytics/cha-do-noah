// O EXEMPLO DE COMO PREENCHER (jm, 29/11/2026: "facilitar a identificação da onde as pessoas precisam clicar",
// "tipo um cartão exemplo ao lado"). Um cartãozinho com o formulário de mentirinha e os lugares de tocar em
// vermelho, numerados. No computador fica ao lado do formulário e acompanha a rolagem; no celular, logo antes dele.
// Tocar num quadrado vermelho leva até o campo de verdade, que pisca em vermelho. O que a pessoa já preencheu
// vira um ✓ verdinho. Não muda nada no formulário: só mostra o caminho. Os textos ficam em CHA.exemplo.
(() => {
  const E = CHA.exemplo;
  const form = document.getElementById("form");
  const fala = document.querySelector(".fala-do-noah");
  if (!E || !form || !fala) return;

  const $ = (seletor) => document.querySelector(seletor);
  function criar(tag, classe, texto) {
    const el = document.createElement(tag);
    if (classe) el.className = classe;
    if (texto != null) el.textContent = texto;
    return el;
  }
  const maiuscula = (t) => t.charAt(0).toUpperCase() + t.slice(1);

  // os pedacinhos do formulário de mentirinha
  const entrada = (texto) => criar("span", "exemplo-entrada", texto);
  function chips(lista, marcado, cor) {
    const linha = criar("span", "exemplo-chips");
    for (const t of lista) {
      linha.append(criar("span", t.toLowerCase() === marcado.toLowerCase() ? `exemplo-chip marcado ${cor}` : "exemplo-chip", t));
    }
    return linha;
  }
  function mimo() {
    const chip = criar("span", "exemplo-mimo");
    chip.append(criar("span", "exemplo-mimo-presente", "🎁"), criar("span", "exemplo-mimo-texto", CHA.mimo.convite),
      criar("span", "exemplo-mimo-marca"));
    return chip;
  }

  const chamados = [...form.querySelectorAll('input[name="chamado"]')].map((r) => r.value);
  const textoBotao = $("#gerar").textContent.trim();
  const PASSOS = [
    {
      id: "nome", rotulo: "Seu nome", mini: () => [entrada(E.nome)],
      alvo: () => $("#nome"),
      feito: () => ($("#nome").value.match(/\p{L}/gu) || []).length >= 2,
    },
    {
      id: "chamado", rotulo: `Como o ${CHA.bebe} vai te chamar`, mini: () => [chips(chamados.map(maiuscula), E.chamado, "rosa")],
      alvo: () => form.querySelector('input[name="chamado"]:checked') || form.querySelector('input[name="chamado"]'),
      mostrar: () => $("#chamados"),
      feito: () => !!form.querySelector('input[name="chamado"]:checked'),
    },
    {
      id: "telefone", rotulo: "Seu WhatsApp", mini: () => [entrada(E.telefone)],
      alvo: () => $("#telefone"),
      feito: () => !!telefoneValido($("#telefone").value),
    },
    {
      id: "fralda", rotulo: `Uma fraldinha pro ${CHA.bebe}`,
      mini: () => [chips(CHA.fraldas.map((f) => f.tamanho), E.tamanho, "azul"),
        criar("span", "exemplo-ou", "ou deixe a mamãe escolher, ou mande um pix")],
      alvo: () => $("#escolha-fralda"),
      feito: () => !!form.querySelector('input[name="tamanho"]:checked'),
    },
    {
      id: "mimo", rotulo: "Um mimo, se quiser", mini: () => [mimo()],
      alvo: () => $("#mimo"),
      mostrar: () => $(".mimo .chip"),
      feito: () => $("#mimo").checked,
    },
    {
      id: "botao", rotulo: "No fim, toque aqui", mini: () => [criar("span", "exemplo-botao", textoBotao)],
      alvo: () => $("#gerar"),
      feito: () => false,
    },
  ];

  // tocar no exemplo: rola até o lugar de verdade, põe o foco nele e faz ele piscar em vermelho
  const suave = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
  let piscando = null;
  let tempo = 0;
  function piscar(el) {
    if (piscando) piscando.classList.remove("exemplo-pisca");
    void el.offsetWidth; // recomeça a piscadinha se tocar de novo
    el.classList.add("exemplo-pisca");
    piscando = el;
    clearTimeout(tempo);
    tempo = setTimeout(() => el.classList.remove("exemplo-pisca"), 2200);
  }
  function irPara(p) {
    const foco = p.alvo();
    if (!foco) return;
    const ver = (p.mostrar && p.mostrar()) || foco;
    ver.scrollIntoView({ behavior: suave, block: "center" });
    try {
      foco.focus({ preventScroll: true });
    } catch (e) {
      // sem foco: tudo bem, a piscadinha mostra onde é
    }
    piscar(ver);
  }

  // o cartãozinho (no celular entra logo depois da fala do Noah; no computador o CSS põe ao lado do formulário)
  const trilho = criar("div", "exemplo-trilho");
  const cartao = criar("aside", "exemplo");
  cartao.id = "exemplo";
  cartao.setAttribute("aria-labelledby", "exemplo-titulo");
  const titulo = criar("h2", "exemplo-titulo", E.titulo);
  titulo.id = "exemplo-titulo";
  cartao.append(criar("span", "exemplo-selo", E.selo), titulo, criar("p", "exemplo-dica", E.dica));
  const lista = criar("ol", "exemplo-passos");
  for (const p of PASSOS) {
    const li = criar("li", "exemplo-passo");
    li.dataset.passo = p.id;
    const botao = criar("button", "exemplo-alvo");
    botao.type = "button";
    const caixa = criar("span", "exemplo-caixa");
    caixa.setAttribute("aria-hidden", "true");
    caixa.append(...p.mini());
    botao.append(criar("span", "exemplo-rotulo", p.rotulo), caixa);
    botao.addEventListener("click", () => irPara(p));
    li.append(botao);
    lista.append(li);
    p.li = li;
    p.botao = botao;
  }
  cartao.append(lista);
  trilho.append(cartao);
  fala.after(trilho);

  // o que já foi preenchido vira ✓; com a lista das fraldas completa, o passo da fralda some (e os números andam)
  const fralda = PASSOS.find((p) => p.id === "fralda");
  function atualizar() {
    fralda.li.hidden = $("#escolha-fralda").classList.contains("lista-completa");
    let n = 0;
    for (const p of PASSOS) {
      const feito = p.feito();
      p.li.classList.toggle("feito", feito);
      if (!p.li.hidden) n += 1;
      p.botao.setAttribute("aria-label", `Passo ${n}: ${p.rotulo}${feito ? " (feito)" : ""}. Toque pra ir até lá.`);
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
