// Página do jm: os 3 links (convite, papai e mamãe), quem já preencheu (com o "Tirar" de cada pessoa e o
// "Atualizar"), a lista em Excel, a contagem das fraldas, o link do sorteio, as mensagens e o botão de limpar.
// Tudo com a senha, que é conferida na planilha (o site não sabe a senha).
(() => {
  const $ = (seletor) => document.querySelector(seletor);
  const url = CHA.planilha;
  const MEMORIA = "cha-do-noah-pin";
  const SORTEIO = "cha-do-noah-sorteio"; // o que o sorteio deste aparelho guardou (entra no Excel)
  const metas = CHA.metas; // só as fraldas abertas (a "lista completa" daqui é a mesma do site)
  let pin = "";
  let ultima = null; // a última lista que veio da planilha (pro Excel)

  $("#rostinho").innerHTML = DESENHOS.iconeSvg(true);
  const [ano, mes, dia] = CHA.data.split("-").map(Number);
  const data = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date(ano, mes - 1, dia));
  $("#data").textContent = data.charAt(0).toUpperCase() + data.slice(1) + (CHA.horario ? ` · ${CHA.horario}` : "");

  const criar = (tag, classe, texto) => {
    const el = document.createElement(tag);
    if (classe) el.className = classe;
    if (texto) el.textContent = texto;
    return el;
  };

  // os 3 links (jm, 12/12), cada um com o Copiar e o "Mandar no WhatsApp" (abre o WhatsApp pra escolher a pessoa)
  const site = new URL(".", location.href).href;
  const LINKS_DO_CHA = [
    { titulo: "💌 O convite do chá", texto: "Com o endereço e o mapa. É o link de quem vai ao chá.", url: site },
    { titulo: "💙 O cartão de lembrança do papai", texto: "Pra quem vai entregar a fraldinha para o papai. Não mostra o endereço nem a data.", url: `${site}papai.html` },
    { titulo: "💗 O cartão de lembrança da mamãe", texto: "Pra quem vai entregar a fraldinha pra mamãe. Não mostra o endereço nem a data.", url: `${site}mamae.html` },
  ];
  async function copiar(texto) {
    try {
      await navigator.clipboard.writeText(texto);
      return true;
    } catch (e) {
      const campo = criar("textarea");
      campo.value = texto;
      campo.setAttribute("readonly", "");
      campo.style.cssText = "position:fixed;top:0;left:0;opacity:0;";
      document.body.append(campo);
      campo.select();
      let ok = false;
      try {
        ok = document.execCommand("copy");
      } catch (e2) {
        ok = false;
      }
      campo.remove();
      return ok;
    }
  }
  for (const l of LINKS_DO_CHA) {
    const item = criar("li", "link-do-cha");
    item.append(criar("strong", "", l.titulo), criar("span", "link-texto", l.texto), criar("code", "link-url", l.url));
    const botoes = criar("div", "link-botoes");
    const botaoCopiar = criar("button", "botao-copiar", "📋 Copiar");
    botaoCopiar.type = "button";
    botaoCopiar.addEventListener("click", async () => {
      const ok = await copiar(l.url);
      botaoCopiar.textContent = ok ? "✓ Copiado" : "Não deu: segure no link e copie";
      setTimeout(() => (botaoCopiar.textContent = "📋 Copiar"), 2500);
    });
    const whats = criar("a", "botao-whats-link", "💚 Mandar no WhatsApp");
    whats.href = `https://api.whatsapp.com/send?text=${encodeURIComponent(l.url)}`;
    whats.target = "_blank";
    whats.rel = "noopener";
    botoes.append(botaoCopiar, whats);
    item.append(botoes);
    $("#links-do-cha").append(item);
  }

  // as mensagens (sempre aparecem; com a planilha, mostra quem ganhou cada uma)
  function mostrarMensagens(quemGanhou) {
    const lista = $("#mensagens");
    lista.replaceChildren();
    CHA.mensagens.forEach((m, i) => {
      const item = criar("li");
      item.append(criar("b", "", m.oi.split("{nome}").join("(nome)")), document.createTextNode(` ${m.recado.split("{nome}").join("(nome)")}`));
      const quem = quemGanhou[i + 1];
      if (quem) item.append(criar("span", "usada", `✓ ${quem.join(", ")}`));
      lista.append(item);
    });
  }
  mostrarMensagens({});

  if (!url) {
    $("#sem-planilha").hidden = false;
    $("#form-pin").hidden = true;
    return;
  }

  async function pedir(corpo) {
    try {
      const r = await fetch(url, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(corpo), cache: "no-store" });
      return await r.json();
    } catch (e) {
      return null;
    }
  }

  function mostrar(r) {
    const s = r.situacao;
    const contagem = $("#contagem");
    contagem.replaceChildren();
    // as fechadas (jm, 26/12: P e M) continuam aqui com quantas vieram, mas sem "faltam": ninguém novo escolhe
    const tem = (f) => s.fraldas[f.tamanho] || 0;
    for (const f of CHA.fraldas) {
      const barra = criar("div", `barra${f.fechada ? " fechada" : tem(f) >= f.pacotes ? " completa" : ""}`);
      const fundo = criar("div", "barra-fundo");
      const cheia = criar("div", "barra-cheia");
      cheia.style.width = f.fechada ? (tem(f) ? "100%" : "0%") : `${Math.min(100, (100 * tem(f)) / f.pacotes)}%`;
      fundo.append(cheia);
      barra.append(criar("span", "", f.tamanho), fundo, criar("small", "", f.fechada ? `${tem(f)} · fechada` : `${tem(f)} de ${f.pacotes}`));
      contagem.append(barra);
    }
    const fechadas = CHA.fraldas.filter((f) => f.fechada).map((f) => f.tamanho);
    $("#nota-fechadas").textContent = fechadas.length
      ? `${fechadas.length === 1 ? "Fechada" : "Fechadas"} no site: ${fechadas.length > 1 ? `${fechadas.slice(0, -1).join(", ")} e ${fechadas[fechadas.length - 1]}` : fechadas[0]} (ninguém novo escolhe). Quem já escolheu continua na lista.`
      : "";
    // a lista: o que veio das fechadas (fechou com isso) + o que se espera das abertas
    const soma = CHA.fraldas.reduce((t, f) => t + (f.fechada ? tem(f) : f.pacotes), 0);
    const pix = r.pessoal.filter((p) => p.quemEscolheu === "pix").length;
    const semFralda = r.pessoal.filter((p) => !p.fralda && p.quemEscolheu !== "pix").length;
    const extras = [pix ? `${pix} ${pix === 1 ? "vai mandar pix" : "vão mandar pix"}` : "", semFralda ? `${semFralda} sem fralda` : ""].filter(Boolean);
    $("#total").textContent = `${r.pessoal.length} ${r.pessoal.length === 1 ? "pessoa preencheu" : "pessoas preencheram"} (das ${soma} fraldas da lista)` +
      (extras.length ? `, ${extras.join(", ")}.` : ".");
    // por qual link vieram e quantos mimos de cada (só aqui: no site não aparece contador nenhum)
    const linkDe = (p) => p.link || "convite";
    const porLink = [["convite", "pelo convite"], ["papai", "pelo papai"], ["mamãe", "pela mamãe"]]
      .map(([l, texto]) => [r.pessoal.filter((p) => linkDe(p) === l).length, texto])
      .filter(([q]) => q)
      .map(([q, texto]) => `${q} ${texto}`);
    // cada pedaço inteiro numa linha ("1 pela mamãe" não quebra no meio)
    const emPedacos = (el, inicio, pedacos) => {
      el.replaceChildren();
      if (!pedacos.length) return;
      el.append(inicio);
      pedacos.forEach((t, i) => el.append(...(i ? [" · "] : []), criar("span", "", t)));
    };
    emPedacos($("#por-link"), "Vieram: ", porLink);
    const mimos = {};
    r.pessoal.filter((p) => p.mimo).forEach((p) => {
      const item = (p.mimoItem || "mimo").replace(/^1\s+/, "");
      mimos[item] = (mimos[item] || 0) + 1;
    });
    emPedacos($("#mimos"), "🎁 Mimos: ", Object.entries(mimos).map(([item, q]) => `${q} × ${item}`));
    $("#nota-completa").hidden = !s.cheia;

    const lista = $("#lista");
    lista.replaceChildren();
    $("#quantos").textContent = `(${r.pessoal.length})`;
    if (!r.pessoal.length) lista.append(criar("li", "vazio", "Ninguém preencheu ainda."));
    const quemGanhou = {};
    // a mais nova primeiro; o Nº é a ordem em que preencheram (o mesmo do Excel e do sorteio)
    r.pessoal.forEach((p, i) => (p.numero = i + 1));
    for (const p of r.pessoal.slice().reverse()) {
      const item = criar("li", "pessoa");
      const cabeca = criar("div", "pessoa-cabeca");
      cabeca.append(criar("span", "numero", `${p.numero}. `), criar("strong", "", `${p.nome}${p.chamado ? ` (${p.chamado})` : ""}`));
      // tirar só esta pessoa da lista (jm, 12/12: "somente eu ter um acesso pra zerar ou tirar algum")
      const tirar = criar("button", "botao-tirar", "Tirar");
      tirar.type = "button";
      tirar.setAttribute("aria-label", `Tirar ${p.nome} da lista`);
      tirar.addEventListener("click", () => tirarDaLista(p, tirar));
      item.append(cabeca, tirar);
      const quando = new Date(p.quando);
      const detalhes = [
        p.fralda ? `Fralda ${p.fralda}${p.quemEscolheu === "a mamãe" ? " (a mamãe escolheu)" : ""}`
          : p.quemEscolheu === "pix" ? "Pix 💙 (no lugar da fralda)" : "Sem fralda (a lista já estava completa)",
        p.mimo ? `+ ${p.mimoItem || "mimo"} 🎁` : "",
        linkDe(p) === "papai" ? "pelo link do papai" : linkDe(p) === "mamãe" ? "pelo link da mamãe" : "pelo convite",
        p.mensagem ? `mensagem nº ${p.mensagem}` : "",
        p.whatsapp,
        isNaN(quando) ? "" : quando.toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }),
      ].filter(Boolean);
      // cada pedaço inteiro numa linha (o telefone não quebra no meio)
      const linhaDetalhes = criar("span", "detalhes");
      detalhes.forEach((d, j) => linhaDetalhes.append(...(j ? [document.createTextNode(" · ")] : []), criar("span", "", d)));
      item.append(linhaDetalhes);
      lista.append(item);
      if (p.mensagem) (quemGanhou[p.mensagem] = quemGanhou[p.mensagem] || []).push(p.nome);
    }
    mostrarMensagens(quemGanhou);
    ultima = r;
    $("#painel-pessoal").hidden = false;
    $("#entrar").hidden = true;
  }

  async function entrar(senha) {
    $("#aviso-pin").textContent = "";
    const r = await pedir({ acao: "lista", pin: senha, metas });
    if (!r) {
      $("#aviso-pin").textContent = "Não consegui falar com a planilha. Confira a internet e tente de novo.";
      return false;
    }
    if (!r.ok) {
      $("#aviso-pin").textContent = r.erro === "espera"
        ? "Muitas senhas erradas seguidas: por segurança, a planilha não aceita senha por 15 minutos. Depois tente de novo."
        : "Senha errada.";
      return false;
    }
    pin = senha;
    try {
      localStorage.setItem(MEMORIA, senha);
    } catch (e) {
      // sem memória: pede a senha da próxima vez
    }
    mostrar(r);
    return true;
  }

  // tira uma pessoa só: ela vai para a aba "Arquivo" da planilha (nada se perde) e a fralda dela fica livre
  async function tirarDaLista(p, botao) {
    // (a fralda de um tamanho fechado não fica livre: ninguém novo escolhe ele)
    const fralda = p.fralda && p.fralda in metas ? ` A fralda ${p.fralda} fica livre de novo.` : "";
    if (!confirm(`Tirar "${p.nome}" da lista?\n\nVai para a aba "Arquivo" da planilha (nada se perde).${fralda}`)) return;
    botao.disabled = true;
    botao.textContent = "Tirando...";
    const r = await pedir({ acao: "tirar", pin, quando: p.quando, whatsapp: p.whatsapp, nome: p.nome, metas });
    const aviso = $("#aviso-lista");
    aviso.textContent = r && r.ok ? `Pronto! "${p.nome}" saiu da lista e foi para o Arquivo da planilha.`
      : r && r.erro === "nao-achei" ? `"${p.nome}" já não estava mais na lista.`
      : "Não consegui tirar. Confira a internet e tente de novo.";
    aviso.classList.toggle("ruim", !(r && (r.ok || r.erro === "nao-achei")));
    if (!(await entrar(pin))) {
      botao.disabled = false;
      botao.textContent = "Tirar";
    }
  }

  // pega a lista de novo, pra ver quem acabou de preencher
  $("#atualizar").addEventListener("click", async () => {
    const botao = $("#atualizar");
    const aviso = $("#aviso-lista");
    botao.disabled = true;
    botao.textContent = "Atualizando...";
    const ok = await entrar(pin);
    aviso.classList.toggle("ruim", !ok);
    aviso.textContent = ok ? `Lista atualizada às ${new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}.` : "Não consegui atualizar. Confira a internet e tente de novo.";
    botao.disabled = false;
    botao.textContent = "🔄 Atualizar";
  });

  $("#form-pin").addEventListener("submit", (e) => {
    e.preventDefault();
    entrar($("#pin").value.trim());
  });

  $("#baixar-excel").addEventListener("click", async () => {
    const botao = $("#baixar-excel");
    const texto = botao.textContent;
    $("#aviso-excel").textContent = "";
    botao.disabled = true;
    botao.textContent = "Fazendo a lista...";
    try {
      // pega a lista de novo, pra sair com quem acabou de preencher
      const r = (await pedir({ acao: "lista", pin, metas })) || ultima;
      if (r && r.ok) mostrar(r);
      let sorteio = [];
      try {
        sorteio = (JSON.parse(localStorage.getItem(SORTEIO) || "null") || {}).premios || [];
      } catch (e) {
        // sem memória: o Excel sai sem a aba do sorteio
      }
      await LISTA_EXCEL.baixar({ pessoal: ultima.pessoal, sorteio });
    } catch (e) {
      console.error(e);
      $("#aviso-excel").textContent = "Não consegui fazer o Excel. Confira a internet e tente de novo.";
    } finally {
      botao.disabled = false;
      botao.textContent = texto;
    }
  });

  $("#limpar").addEventListener("click", async () => {
    const quantas = ultima ? ultima.pessoal.length : 0;
    if (!confirm(`Tirar TODO MUNDO da lista (${quantas} ${quantas === 1 ? "pessoa" : "pessoas"})?\n\nVai tudo para o Arquivo da planilha e a contagem começa do zero. Para tirar uma pessoa só, use o "Tirar" dela.`)) return;
    const r = await pedir({ acao: "limpar", pin });
    $("#aviso-limpar").textContent = r && r.ok ? `Pronto! ${r.limpos} ${r.limpos === 1 ? "pessoa foi" : "pessoas foram"} para o Arquivo. Pode mandar o link 💙` : "Não consegui limpar. Tente de novo.";
    entrar(pin);
  });

  try {
    const salvo = localStorage.getItem(MEMORIA);
    if (salvo) entrar(salvo);
  } catch (e) {
    // sem memória: a senha é digitada
  }
})();
