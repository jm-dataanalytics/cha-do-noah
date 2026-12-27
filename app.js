// Chá do Noah: a pessoa coloca o nome e o WhatsApp, diz como o Noah vai chamar ela (titia, titio...),
// escolhe a fraldinha (ou deixa a mamãe escolher, ou manda um pix) e, se quiser, um mimo (shampoo, sabonete, pomada
// ou lenço). Só aparecem as fraldas abertas (CHA.fraldasAbertas: a P e a M fecharam em 26/12). O site faz 2 cartões em PNG:
// o recado do Noah e o lembrete. Com a planilha ligada (CHA.planilha), o site conta as fraldas na
// proporção, não deixa a mensagem repetir e, quando a lista inteira completa, para de pedir fralda.

// ---------- regras ----------

function soDigitos(texto) {
  return String(texto || "").replace(/\D/g, "");
}

// aceita (21) 99999-9999, 21999999999, +55 21 99999-9999...; devolve DDD + número, ou null
function telefoneValido(texto) {
  let d = soDigitos(texto).replace(/^0+/, "");
  if ((d.length === 12 || d.length === 13) && d.startsWith("55")) d = d.slice(2);
  return d.length === 10 || d.length === 11 ? d : null;
}

function telefoneFormatado(d) {
  return d.length === 11
    ? `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`
    : `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
}

const PALAVRAS_PEQUENAS = new Set(["da", "de", "do", "das", "dos", "e"]);
// "ana paula" e "ANA PAULA" viram "Ana Paula"; quem já escreveu com maiúsculas do seu jeito fica como escreveu
function nomeArrumado(texto) {
  const limpo = String(texto || "").replace(/\s+/g, " ").trim();
  if (limpo !== limpo.toLowerCase() && limpo !== limpo.toUpperCase()) return limpo;
  return limpo
    .toLowerCase()
    .split(" ")
    .map((p, i) => (i > 0 && PALAVRAS_PEQUENAS.has(p) ? p : p.charAt(0).toUpperCase() + p.slice(1)))
    .join(" ");
}

function semAcento(texto) {
  return texto.normalize("NFD").replace(/[̀-ͯ]/g, "");
}

// um número fixo pra cada texto (cyrb53): a mesma pessoa sempre cai no mesmo resultado
function numeroDoTexto(texto) {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < texto.length; i++) {
    const c = texto.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761);
    h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507);
  h1 ^= Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507);
  h2 ^= Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return 4294967296 * (2097151 & h2) + (h1 >>> 0);
}

// (procura em todas, até nas fechadas: quem escolheu a M antes de fechar, e volta, recebe o cartão da M)
function fraldaDoTamanho(tamanho) {
  return CHA.fraldas.find((f) => f.tamanho === tamanho) || null;
}

// sem a planilha, "a mamãe escolhe" pelo telefone, na proporção da lista (a mesma pessoa sempre tira o mesmo);
// só entre as abertas
function fraldaPara(telefone) {
  const vagas = [];
  for (const f of CHA.fraldasAbertas) for (let i = 0; i < f.pacotes; i++) vagas.push(f);
  return vagas[numeroDoTexto(`fralda|${telefone}`) % vagas.length];
}

// como o Noah chama a pessoa: "titia Ana", "titio Carlos"
function comoONoahChama(chamado, nome) {
  return chamado ? `${chamado} ${nome}` : nome;
}

// a mensagem nº n (de 1 a 100), já com o nome
function mensagem(n, chamadoENome) {
  const m = CHA.mensagens[(n - 1) % CHA.mensagens.length];
  const troca = (t) => t.split("{nome}").join(chamadoENome);
  return { saudacao: troca(m.oi), corpo: troca(m.recado) };
}

// sem a planilha, o número vem do telefone e do nome (aí pode repetir entre pessoas diferentes)
function mensagemLocal(telefone, nome) {
  return 1 + (numeroDoTexto(`recado|${telefone}|${semAcento(nome).toLowerCase()}`) % CHA.mensagens.length);
}

// o recadinho do mimo no lembrete: um dos recadinhos daquele mimo (pomada, lenço...), ou um geral
function mimoPara(telefone, nome, item) {
  const lista = (item && CHA.mimo.recadinhos[item]) || CHA.mimo.mensagens;
  return lista[numeroDoTexto(`mimo|${telefone}|${semAcento(nome).toLowerCase()}`) % lista.length];
}

// no cartão, os emojis saem (em celular antigo eles viram quadradinho dentro da imagem)
function semEmoji(texto) {
  return texto
    .replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}\u{1F3FB}-\u{1F3FF}]/gu, "")
    .replace(/\s+([!?.,…])/g, "$1")
    .replace(/\s{2,}/g, " ")
    .trim();
}

// os emojis do fim ficam grudados um no outro e na palavra de antes (pra o ❤️ não cair sozinho na última linha)
function semOrfao(texto) {
  return texto
    .replace(/([\p{Extended_Pictographic}\u{FE0F}])(?=\p{Extended_Pictographic})/gu, "$1\u2060")
    .replace(/\s+(?=[\p{Extended_Pictographic}\u{FE0F}\u{200D}\u{2060}]+$)/u, "\u00A0");
}

// o link do papai ou da mamãe (no convite: undefined)
const LINK = CHA.links[CHA.link];

function dataPorExtenso() {
  const [ano, mes, dia] = CHA.data.split("-").map(Number);
  const texto = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long", year: "numeric" })
    .format(new Date(ano, mes - 1, dia));
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

// tudo o que os cartões precisam
// semFralda: a pessoa preencheu depois que a lista completou (fralda = null: leva só o abraço)
// pix: a pessoa manda um pix no lugar da fralda (fralda = null)
// mimo: o item que a pessoa escolheu ("1 pomada para assaduras"); true = leva um mimo, sem saber qual; "" = sem mimo
// Nos links do papai e da mamãe, o cartão é o "cartão de lembrança" (o texto deles) no lugar da cartinha nº 1 a 100.
function montarDados({ nome, chamado = "", telefone, tamanho = "*", mimo = "", numero = 0, mamaeEscolheu = false, semFralda = false, pix = false }) {
  const chamadoENome = comoONoahChama(chamado, nome);
  const n = numero || mensagemLocal(telefone, nome);
  const fralda = semFralda || pix ? null : fraldaDoTamanho(tamanho) || fraldaPara(telefone);
  // o mimo vai junto com a fralda; quem manda pix ou chega com a lista completa não leva
  const comMimo = !!mimo && !!fralda;
  const item = comMimo && typeof mimo === "string" ? mimo : "";
  return {
    nome: chamadoENome,
    telefone,
    fralda,
    pix: pix && !semFralda,
    mamaeEscolheu: !semFralda && !pix && (mamaeEscolheu || tamanho === "*"),
    numero: LINK ? 0 : n,
    mimoItem: item,
    mimo: comMimo ? mimoPara(telefone, nome, item) : "",
    ...(LINK ? { saudacao: `Oi, ${chamadoENome}!`, corpo: semEmoji(LINK.lembranca) } : mensagem(n, chamadoENome)),
    dataExtenso: dataPorExtenso(),
  };
}

// o endereço numa linha só ("Condomínio..., Estrada..., Bairro..., CEP: ...")
// (o endereço pode estar em partes ou numa linha só no config.js)
const partesDoEndereco = () => [].concat(CHA.local || []).filter(Boolean);
const enderecoNumaLinha = () => partesDoEndereco().join(", ");

function textoDoWhatsApp(d, link) {
  // no WhatsApp o emoji aparece bem: o cartão de lembrança vai com o texto do jm do jeitinho que ele escreveu
  const linhas = [`*${CHA.titulo}* 💙`, "", `${d.saudacao} ${LINK ? LINK.lembranca : d.corpo}`, ""];
  if (d.fralda) {
    linhas.push(LINK
      ? `Lembrete: *${CHA.levar}*, tamanho *${d.fralda.tamanho}* (${d.fralda.nome}). ${LINK.entregar}`
      : `Lembrete: no dia do chá, levar *${CHA.levar}*, tamanho *${d.fralda.tamanho}* (${d.fralda.nome}).`);
  } else if (d.pix) {
    linhas.push(`Lembrete: o pix para o ${CHA.bebe} 💙 Chave (${CHA.pix.tipoChave}): *${CHA.pix.chave}* (${CHA.pix.linhaDoBanco}).`);
  } else {
    linhas.push(LINK ? "As fraldas da lista já estão garantidas: não precisa mandar nada! 💙" : "Lembrete: as fraldas da lista já estão garantidas, então é só levar você! 💙");
  }
  if (d.mimo) linhas.push(`🎁 E o mimo: *${d.mimoItem || `um mimo para o ${CHA.bebe}`}*. ${d.mimo}`);
  if (!LINK) {
    linhas.push("", `📅 ${d.dataExtenso}`);
    if (CHA.horario) linhas.push(`⏰ ${CHA.horario}`);
    if (enderecoNumaLinha()) linhas.push(`📍 ${enderecoNumaLinha()}`);
    if (CHA.portaria) linhas.push(`📲 ${CHA.portaria}`);
    if (CHA.observacao) linhas.push("", CHA.observacao);
  }
  linhas.push("", `Seus cartões: ${link}`);
  return linhas.join("\n");
}

// ---------- a planilha (a "memória" do site; opcional) ----------

const PLANILHA = (() => {
  const url = CHA.planilha;
  // só as fraldas abertas: a planilha conta, completa e escolhe (na "mamãe escolhe") só entre elas
  const metas = () => ({ ...CHA.metas });
  const metasTexto = () => Object.entries(CHA.metas).map(([t, n]) => `${t}:${n}`).join(",");

  async function pedir(opcoes, ms) {
    const ctrl = new AbortController();
    const prazo = setTimeout(() => ctrl.abort(), ms);
    try {
      const r = await fetch(opcoes.url, { ...opcoes, signal: ctrl.signal, cache: "no-store" });
      return await r.json();
    } catch (e) {
      return null; // sem internet ou a planilha demorou: o site segue sozinho
    } finally {
      clearTimeout(prazo);
    }
  }

  return {
    ligada: !!url,
    metas,
    async situacao() {
      if (!url) return null;
      const r = await pedir({ url: `${url}?acao=situacao&metas=${encodeURIComponent(metasTexto())}` }, 10000);
      return r && r.ok ? r.situacao : null;
    },
    // texto puro (sem "application/json") pra o Google aceitar o pedido vindo de outro site
    enviar(corpo, ms = 25000) {
      if (!url) return Promise.resolve(null);
      return pedir({ url, method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(corpo) }, ms);
    },
  };
})();

// ---------- tela ----------

(() => {
  const $ = (seletor) => document.querySelector(seletor);
  const form = $("#form");
  const campoNome = $("#nome");
  const campoTelefone = $("#telefone");
  const caixaMimo = $(".mimo"); // o mimo inteiro (muda de lugar: embaixo dos tamanhos ou da caixinha da mamãe)
  const aviso = $("#aviso");
  const botaoGerar = $("#gerar");
  const resultado = $("#resultado");
  const avisoResultado = $("#aviso-resultado");
  const MEMORIA = "cha-do-noah";
  const CHAMADOS = ["titia", "titio", "vovó", "vovô"];
  const TEXTO_BOTAO = botaoGerar.innerHTML;
  let arquivos = [];
  let enderecos = [];
  let dadosAtuais = null;
  // quando a pessoa escolhe titia/titio na mão, vale pra aquele primeiro nome; outro nome (outra pessoa no
  // mesmo celular) volta a adivinhar
  let chamadoManualPara = "";
  const primeiroNome = (texto) => semAcento((String(texto || "").trim().split(/\s+/)[0] || "").toLowerCase());

  const criar = (tag, classe, texto) => {
    const el = document.createElement(tag);
    if (classe) el.className = classe;
    if (texto) el.textContent = texto;
    return el;
  };

  document.title = CHA.titulo;
  // nos links do papai e da mamãe: "UM RECADINHO DO" pequenininho em cima e "Noah" grande (igual na prévia do WhatsApp)
  const chamadaDoTitulo = LINK && CHA.titulo.endsWith(` ${CHA.bebe}`) ? CHA.titulo.slice(0, -CHA.bebe.length - 1) : "";
  if (chamadaDoTitulo) {
    $("#titulo").textContent = "";
    $("#titulo").append(criar("span", "titulo-chamada", chamadaDoTitulo), ` ${CHA.bebe}`);
  } else {
    $("#titulo").textContent = CHA.titulo;
  }
  // o horário vai junto com a data (jm, 12/12); "2027 · 15h" não quebra no meio
  $("#data").textContent = LINK ? LINK.subtitulo : CHA.horario ? `${dataPorExtenso()}\u00A0·\u00A0${CHA.horario}` : dataPorExtenso();
  // o endereço (só no convite): o condomínio em negrito, o resto embaixo e o botão que abre o mapa
  if (!LINK && partesDoEndereco().length) {
    const [lugar, ...resto] = partesDoEndereco();
    const onde = $("#onde");
    const texto = criar("p", "onde-texto");
    // uma linha pra rua e outra pro resto ("Bairro Glória – Macaé/RJ · CEP: 27933-270"), igual no lembrete
    texto.append(criar("strong", "onde-lugar", `📍 ${lugar}`));
    const [rua, ...cidade] = resto;
    for (const parte of [rua, cidade.join(" · ")]) if (parte) texto.append(criar("span", "onde-endereco", parte));
    const mapa = criar("a", "onde-mapa", "Abrir no mapa");
    mapa.href = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(partesDoEndereco().map((l) => l.replace(/^CEP:?\s*/i, "")).join(", "))}`;
    mapa.target = "_blank";
    mapa.rel = "noopener";
    onde.append(texto, mapa);
    // o aviso da portaria (o QR code), embaixo do botão do mapa
    if (CHA.portaria) {
      const portaria = criar("p", "onde-portaria");
      portaria.append(criar("span", "onde-portaria-icone", "📲"), criar("span", "", CHA.portaria));
      onde.append(portaria);
    }
    onde.hidden = false;
  }
  $("#bebe").innerHTML = DESENHOS.paraSvg(DESENHOS.bebe, `Desenho do ${CHA.bebe}`);
  $("#convite-oi").textContent = CHA.convite.oi;
  $("#convite-barriguinha").textContent = CHA.convite.barriguinha;
  $("#titulo-ajudinha").textContent = semOrfao(CHA.convite.tituloAjudinha);
  $("#convite-ajudinha").textContent = CHA.convite.ajudinha;
  $("#convite-mamae").textContent = CHA.convite.mamaeEscolhe;
  $("#pedido-mamae").textContent = CHA.convite.pedidoMamae;
  $("#botao-mamae").textContent = CHA.convite.botaoMamae;
  $("#pedido-pix").textContent = CHA.pix.pedido;
  $("#botao-pix").textContent = CHA.pix.botao;
  $("#pix-fala").textContent = CHA.pix.fala;
  $("#pix-obrigado").textContent = CHA.pix.obrigado;
  $("#mimo-titulo").textContent = CHA.mimo.titulo;
  $("#mimo-explicacao").textContent = CHA.mimo.explicacao;
  $("#mimo-presente").innerHTML = DESENHOS.paraSvg(DESENHOS.presente);
  $("#privacidade").textContent = PLANILHA.ligada
    ? `🔒 Seu nome e seu WhatsApp vão só para os pais do ${CHA.bebe}.`
    : "🔒 Seu nome e seu telefone não saem do seu aparelho.";
  CARTOES.carregarFontes(); // as letras dos cartões já vão baixando

  // os bichinhos espiando por cima do formulário (o CSS sobe cada desenho até a borda ficar no topo do painel)
  document.querySelectorAll("[data-bicho]").forEach((el) => {
    const bicho = DESENHOS[el.dataset.bicho];
    el.innerHTML = DESENHOS.paraSvg(DESENHOS.parte(bicho, el.dataset.parte));
    el.style.setProperty("--borda", (bicho.borda / bicho.largura).toFixed(4));
  });

  // a caixinha do pix (no formulário e depois dos cartões): a chave, o Copiar e o passo a passo,
  // pra quem não é acostumado com pix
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
  // o ursinho do pix (jm, 12/12): ao tocar em Copiar, ele aparece sorrindo, a moedinha pula e gira perto dele,
  // ele abraça a moedinha, aparece o balãozinho de obrigado e os coraçõezinhos. As 2 imagens do ursinho (esperando
  // e já com a moedinha no colo) só baixam quando a pessoa escolhe o pix. Sem animação (quem pediu menos movimento
  // no celular), aparece direto o final: o ursinho abraçado na moedinha, o balãozinho e os corações.
  const SVG_MOEDA = (id) => `<svg viewBox="0 0 100 100"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFD94F"/><stop offset=".55" stop-color="#FFC046"/><stop offset="1" stop-color="#FF9A3A"/></linearGradient></defs><circle cx="50" cy="50" r="46" fill="url(#${id})" stroke="#8E3A26" stroke-width="5"/><circle cx="50" cy="50" r="32" fill="none" stroke="#C0612F" stroke-width="2.5"/><circle cx="50" cy="51" r="20" fill="#FF7D39" stroke="#9E4429" stroke-width="3.2"/><path d="M20 38A32 32 0 0 1 40 19" fill="none" stroke="#FFF4C8" stroke-width="5" stroke-linecap="round"/></svg>`;
  const SVG_BRILHO = '<svg viewBox="0 0 20 20"><path d="M10 0 L12.6 7.4 L20 10 L12.6 12.6 L10 20 L7.4 12.6 L0 10 L7.4 7.4 Z"/></svg>';
  const SVG_CORACAO = '<svg viewBox="0 0 24 22"><path d="M12 21.2C5 15.6.8 11.6.8 6.9.8 3.4 3.5.8 6.8.8 9 .8 10.9 2 12 3.8 13.1 2 15 .8 17.2.8c3.3 0 6 2.6 6 6.1 0 4.7-4.2 8.7-11.2 14.3z"/></svg>';
  let abracos = 0;
  function montarAbraco() {
    abracos += 1;
    const el = criar("div", "pix-abraco");
    el.hidden = true;
    const palco = criar("div", "pix-abraco-palco");
    palco.setAttribute("aria-hidden", "true");
    const chega = criar("div", "pix-abraco-chega"); // o ursinho aparecendo
    const aperta = criar("div", "pix-abraco-aperta"); // o apertinho do abraço
    const imagens = [["ursinho-pix-espera", "pix-urso-espera"], ["ursinho-pix", "pix-urso"]].map(([nome, classe]) => {
      const foto = criar("picture", classe);
      const webp = criar("source");
      webp.type = "image/webp";
      const img = criar("img");
      img.alt = "";
      img.width = 374;
      img.height = 480;
      foto.append(webp, img);
      aperta.append(foto);
      return { nome, webp, img };
    });
    chega.append(aperta);
    const moeda = criar("span", "pix-moeda");
    moeda.innerHTML = SVG_MOEDA(`pix-moeda-cor-${abracos}`);
    palco.append(chega, moeda);
    for (let i = 1; i <= 3; i++) {
      const brilho = criar("span", `pix-brilho pix-brilho-${i}`);
      brilho.innerHTML = SVG_BRILHO;
      palco.append(brilho);
    }
    for (let i = 1; i <= 5; i++) {
      const coracao = criar("span", `pix-coracao pix-coracao-${i}`);
      coracao.innerHTML = SVG_CORACAO;
      palco.append(coracao);
    }
    const fala = criar("p", "pix-abraco-fala", semOrfao(CHA.pix.abraco));
    fala.setAttribute("aria-live", "polite");
    el.append(fala, palco);

    let pronto = null;
    // baixa as 2 imagens (uma vez só); espera no máximo 2,5 s pra não travar o obrigado
    function preparar() {
      if (!pronto) {
        pronto = Promise.race([
          Promise.all(imagens.map(({ nome, webp, img }) => {
            webp.srcset = `img/${nome}.webp?v=16`;
            img.src = `img/${nome}.png?v=16`;
            return img.decode().catch(() => {});
          })),
          new Promise((ok) => setTimeout(ok, 2500)),
        ]);
      }
      return pronto;
    }
    async function tocar() {
      await preparar();
      el.classList.remove("tocando");
      el.hidden = false;
      void el.offsetWidth; // recomeça do começo se tocar de novo
      el.classList.add("tocando");
      el.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "nearest" });
    }
    function esconder() {
      el.classList.remove("tocando");
      el.hidden = true;
    }
    return { el, preparar, tocar, esconder };
  }
  const abracosDoPix = [];

  document.querySelectorAll("[data-pix]").forEach((caixa) => {
    const linha = criar("div", "pix-linha");
    const botao = criar("button", "botao-copiar", "📋 Copiar");
    botao.type = "button";
    botao.setAttribute("aria-label", `Copiar a chave pix ${CHA.pix.chave}`);
    linha.append(criar("strong", "pix-chave", CHA.pix.chave), botao);
    const passos = criar("ol", "pix-passos");
    const passo = (...partes) => {
      const li = criar("li");
      partes.forEach((p, i) => li.append(i % 2 ? criar("b", "", p) : document.createTextNode(p)));
      passos.append(li);
    };
    passo("Toque em ", "Copiar", ".");
    passo("No app do seu banco, entre em ", "Pix", " e escolha pagar com chave.");
    passo("Cole a chave, ponha o valor e confirme.");
    const abraco = montarAbraco();
    abracosDoPix.push(abraco);
    caixa.append(criar("span", "pix-rotulo", `Chave pix (${CHA.pix.tipoChave})`), linha,
      criar("span", "pix-banco", CHA.pix.linhaDoBanco), passos, abraco.el);
    botao.addEventListener("click", async () => {
      const ok = await copiar(CHA.pix.chave);
      botao.textContent = ok ? "✓ Copiado!" : "Segure na chave pra copiar";
      botao.classList.toggle("copiado", ok);
      setTimeout(() => {
        botao.textContent = "📋 Copiar";
        botao.classList.remove("copiado");
      }, 2600);
      abraco.tocar();
    });
  });

  // as aulinhas (presente de quem faz o pix): depois do "Já fiz o pix", a pessoa escolhe o assunto e o site sorteia
  // uma aulinha dele (ou sorteia o assunto também). Cada assunto sorteia uma vez só por aparelho: voltar na página
  // mostra a mesma aulinha, em vez de sortear outra.
  const AULINHAS = "cha-do-noah-aulinhas";
  let sorteando = false;
  const aulinhasSalvas = () => {
    try {
      return JSON.parse(localStorage.getItem(AULINHAS) || "{}") || {};
    } catch (e) {
      return {};
    }
  };
  const botoesAulinha = CHA.aulinhas.map((a) => {
    const botao = criar("button", "aulinha");
    botao.type = "button";
    const textos = criar("span", "aulinha-textos");
    textos.append(criar("strong", "", a.nome), criar("small", "", a.sobre));
    botao.append(criar("span", "aulinha-icone", a.icone), textos, criar("span", "aulinha-baixar", "🎲 Sortear"));
    botao.addEventListener("click", () => sortearAulinha(a));
    $("#aulinhas-lista").append(botao);
    return botao;
  });
  function mostrarAulinha(a, item) {
    $("#aulinha-saiu").textContent = `${a.icone} ${a.nome}: saiu pra você`;
    $("#aulinha-titulo").textContent = item.titulo;
    $("#aulinha-baixar").href = item.arquivo;
    $("#aulinha-baixar").download = `${item.titulo.replace(/[:/\\?*"<>|]/g, "")} - ${CHA.titulo}.pdf`;
    $("#aulinha-baixar").hidden = false;
    $("#aulinha-dica").hidden = false;
  }
  async function sortearAulinha(a) {
    if (sorteando) return;
    botoesAulinha.forEach((b, i) => b.classList.toggle("escolhida", CHA.aulinhas[i] === a));
    $("#aulinha-sorteada").hidden = false;
    const salvas = aulinhasSalvas();
    let item = a.lista.find((x) => x.arquivo === salvas[a.nome]);
    if (!item) {
      item = a.lista[Math.floor(Math.random() * a.lista.length)];
      // a roletinha: os títulos passam rapidinho antes de parar no sorteado
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches && a.lista.length > 1) {
        sorteando = true;
        $("#aulinha-baixar").hidden = true;
        $("#aulinha-dica").hidden = true;
        $("#aulinha-saiu").textContent = `${a.icone} ${a.nome}: sorteando...`;
        for (let i = 0, espera = 70; espera < 260; i++, espera *= 1.18) {
          $("#aulinha-titulo").textContent = a.lista[i % a.lista.length].titulo;
          await new Promise((ok) => setTimeout(ok, espera));
        }
        sorteando = false;
      }
      salvas[a.nome] = item.arquivo;
      try {
        localStorage.setItem(AULINHAS, JSON.stringify(salvas));
      } catch (e) {
        // sem memória: só sorteia de novo se voltar
      }
    }
    mostrarAulinha(a, item);
    $("#aulinha-sorteada").scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
  // "Tanto faz": sorteia o assunto (de preferência um que ela ainda não pegou)
  $("#sorteia-aulinha").addEventListener("click", () => {
    const salvas = aulinhasSalvas();
    const novos = CHA.aulinhas.filter((a) => !salvas[a.nome]);
    const opcoes = novos.length ? novos : CHA.aulinhas;
    sortearAulinha(opcoes[Math.floor(Math.random() * opcoes.length)]);
  });
  $("#pix-feito").addEventListener("click", () => {
    $("#pix-feito").hidden = true;
    $("#aulinhas").hidden = false;
    $("#aulinhas").scrollIntoView({ behavior: "smooth", block: "nearest" });
  });

  // como o Noah vai chamar a pessoa
  for (const c of CHAMADOS) {
    const opcao = criar("label", "chamado");
    const radio = criar("input");
    radio.type = "radio";
    radio.name = "chamado";
    radio.value = c;
    opcao.append(radio, criar("span", "chip", c.charAt(0).toUpperCase() + c.slice(1)));
    $("#chamados").append(opcao);
  }
  const chamadoMarcado = () => (form.querySelector('input[name="chamado"]:checked') || {}).value || "";
  function marcarChamado(c) {
    form.querySelectorAll('input[name="chamado"]').forEach((r) => (r.checked = r.value === c));
  }
  function atualizarPreviaOi() {
    const nome = NOMES.entender(nomeArrumado(campoNome.value)).nome;
    const c = chamadoMarcado();
    $("#previa-oi").textContent = nome && c ? `O ${CHA.bebe} vai dizer: “Oi, ${comoONoahChama(c, nome)}!” 🥹` : "";
  }
  campoNome.addEventListener("input", () => {
    if (primeiroNome(campoNome.value) !== chamadoManualPara) {
      chamadoManualPara = "";
      marcarChamado(NOMES.entender(nomeArrumado(campoNome.value)).chamado);
    }
    atualizarPreviaOi();
  });
  $("#chamados").addEventListener("change", () => {
    chamadoManualPara = primeiroNome(campoNome.value);
    atualizarPreviaOi();
  });

  // os mimos (jm, 26/12: "coloca tbm pra dar os shampoos, sabonete, pomada, lenço umedecido"): um botãozinho pra cada
  // um, e a pessoa escolhe um (ou nenhum: é opcional). Tocar de novo no escolhido desmarca (por isso são caixinhas de
  // marcar, e marcar uma desmarca as outras). Ficam aqui em cima porque o pintarTamanhos, logo abaixo, já mexe no mimo.
  const opcoesMimo = CHA.mimo.itens.map((m) => {
    const opcao = criar("label", "mimo-item");
    const caixa = criar("input");
    caixa.type = "checkbox";
    caixa.name = "mimo";
    caixa.value = m.item;
    const chip = criar("span", "chip");
    chip.append(criar("strong", "mimo-nome", m.nome), criar("small", "mimo-detalhe", m.detalhe));
    opcao.append(caixa, chip);
    $("#mimo-itens").append(opcao);
    caixa.addEventListener("change", () => {
      if (caixa.checked) opcoesMimo.forEach((outra) => outra !== caixa && (outra.checked = false));
    });
    return caixa;
  });
  const mimoMarcado = () => (opcoesMimo.find((c) => c.checked) || {}).value || "";
  const marcarMimo = (item) => opcoesMimo.forEach((c) => (c.checked = c.value === item));

  // as fraldinhas abertas (do config.js; as fechadas não aparecem); com a planilha, o que já completou fica apagado
  const tamanhos = [];
  for (const f of CHA.fraldasAbertas) {
    const opcao = criar("label", "tamanho");
    const radio = criar("input");
    radio.type = "radio";
    radio.name = "tamanho";
    radio.value = f.tamanho;
    const chip = criar("span", "chip");
    const nome = criar("span", "tamanho-nome", f.nome);
    chip.append(criar("span", "tamanho-letra", f.tamanho), nome);
    opcao.append(radio, chip);
    $("#tamanhos").append(opcao);
    tamanhos.push({ fralda: f, opcao, radio, nome });
  }
  // a lista inteira completou: no lugar dos tamanhos, o Noah agradece e diz que não precisa trazer nada
  let listaCompleta = false;
  function mostrarListaCompleta(sim) {
    listaCompleta = sim;
    $("#escolha-fralda").classList.toggle("lista-completa", sim);
    $("#titulo-ajudinha").textContent = semOrfao(sim ? CHA.convite.tituloCompleta : CHA.convite.tituloAjudinha);
    $("#convite-ajudinha").textContent = sim ? CHA.convite.completa : CHA.convite.ajudinha;
    $("#tamanhos").hidden = sim;
    $("#convite-mamae").hidden = sim;
    $(".mamae-escolhe").hidden = sim;
    // lista completa: também não oferece o pix (o Noah já disse que não precisa trazer nada)
    $(".pix-escolhe").hidden = sim;
    document.querySelectorAll("#escolha-fralda .ou").forEach((ou) => (ou.hidden = sim));
    mostrarPix();
  }

  // (jm, 12/12: "deixe a tela bem menos poluída"): sem os selinhos de "mais pedido". O tamanho que completou fica
  // apagadinho e diz "completo" no lugar do nome. Quantas faltam de cada tamanho não aparece aqui (jm, 12/12:
  // "só eu mesmo ver tá bom"): só no pessoal.html.
  function pintarTamanhos(s) {
    mostrarListaCompleta(!!(s && s.cheia));
    for (const t of tamanhos) {
      const completo = !!s && s.livres.indexOf(t.fralda.tamanho) < 0;
      t.radio.disabled = completo;
      if (completo && t.radio.checked) t.radio.checked = false;
      t.opcao.classList.toggle("completo", completo);
      t.nome.textContent = completo ? "completo 💙" : t.fralda.nome;
    }
    // (pros testes saberem que a planilha já respondeu)
    $("#tamanhos").dataset.planilha = s ? "lida" : "";
    mostrarPix();
  }
  pintarTamanhos(null);
  if (PLANILHA.ligada) PLANILHA.situacao().then((s) => s && pintarTamanhos(s));

  const tamanhoMarcado = () => (form.querySelector('input[name="tamanho"]:checked') || {}).value || "";
  // escolheu o pix: abre a chave e o passo a passo logo embaixo (e o ursinho do pix já vai baixando)
  // (é chamada antes desta linha, pelo pintarTamanhos: por isso não usa o tamanhoMarcado)
  function mostrarPix() {
    const marcado = form.querySelector('input[name="tamanho"]:checked');
    $("#pix-detalhes").hidden = listaCompleta || !marcado || marcado.value !== "pix";
    if (!$("#pix-detalhes").hidden) abracosDoPix.forEach((a) => a.preparar());
    atualizarMimo(marcado ? marcado.value : "");
  }

  // o mimo vai junto com a fralda (jm, 12/12) e fica juntinho dela ("coloque o mimo junto à fralda mais juntinho"):
  // só aparece depois da escolha. Com um tamanho, fica logo embaixo dos tamanhos, com a pontinha apontando pro
  // escolhido; com a mamãe escolhendo, embaixo da caixinha dela. Sem escolha, com o pix ou com a lista completa,
  // não aparece (e o mimo escolhido desmarca).
  function atualizarMimo(valor) {
    const fralda = CHA.fraldasAbertas.find((f) => f.tamanho === valor) || null;
    const mostrar = !listaCompleta && (!!fralda || valor === "*");
    caixaMimo.hidden = !mostrar;
    if (!mostrar) {
      marcarMimo("");
      return;
    }
    const depois = fralda ? $("#tamanhos") : $(".mamae-escolhe");
    if (depois.nextElementSibling !== caixaMimo) depois.after(caixaMimo);
    caixaMimo.classList.toggle("da-mamae", !fralda);
    apontarMimo();
  }
  // a pontinha do mimo fica embaixo do tamanho escolhido (na caixinha da mamãe, no meio)
  function apontarMimo() {
    const marcado = form.querySelector("#tamanhos input:checked");
    if (caixaMimo.hidden || !marcado) return caixaMimo.style.removeProperty("--seta");
    const r = marcado.nextElementSibling.getBoundingClientRect();
    const m = caixaMimo.getBoundingClientRect();
    caixaMimo.style.setProperty("--seta", `${Math.round(r.left + r.width / 2 - m.left)}px`);
  }
  window.addEventListener("resize", apontarMimo);
  $("#escolha-fralda").addEventListener("change", mostrarPix);

  // quem já preencheu neste aparelho encontra tudo de volta
  try {
    const salvo = JSON.parse(localStorage.getItem(MEMORIA) || "null");
    if (salvo) {
      campoNome.value = salvo.nome || "";
      campoTelefone.value = salvo.telefone || "";
      if (salvo.chamado) {
        marcarChamado(salvo.chamado);
        chamadoManualPara = primeiroNome(salvo.nome);
      }
      // (quem escolheu a P ou a M antes de fechar não acha o tamanho aqui: escolhe de novo, e a planilha devolve o dela)
      const radio = salvo.tamanho && form.querySelector(`input[name="tamanho"][value="${CSS.escape(salvo.tamanho)}"]`);
      if (radio && !radio.disabled) radio.checked = true;
      mostrarPix();
      // o mimo escolhido (desde 26/12 fica guardado o item; antes era só true, e aí não marca nenhum)
      if (typeof salvo.mimo === "string" && !caixaMimo.hidden) marcarMimo(salvo.mimo);
      atualizarPreviaOi();
    }
  } catch (e) {
    // navegador sem memória (aba anônima): tudo bem
  }

  campoTelefone.addEventListener("blur", () => {
    const d = telefoneValido(campoTelefone.value);
    if (d) campoTelefone.value = telefoneFormatado(d);
  });

  function avisar(texto, campo) {
    aviso.textContent = texto;
    if (campo) {
      campo.focus({ preventScroll: true });
      campo.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    avisar("");
    const nomeCompleto = nomeArrumado(campoNome.value);
    if ((nomeCompleto.match(/\p{L}/gu) || []).length < 2) return avisar("Escreva o seu nome.", campoNome);
    const telefone = telefoneValido(campoTelefone.value);
    const chamado = chamadoMarcado();
    if (!chamado) return avisar(`Escolha como o ${CHA.bebe} vai te chamar.`, form.querySelector('input[name="chamado"]'));
    if (!telefone) return avisar("Confira o WhatsApp: DDD + número, ex.: (21) 99999-9999.", campoTelefone);
    const tamanho = listaCompleta ? "-" : tamanhoMarcado();
    if (!tamanho) return avisar("Escolha uma fraldinha pra mim (ou deixe a mamãe escolher, ou mande um pix)!", $("#escolha-fralda"));

    botaoGerar.disabled = true;
    botaoGerar.textContent = "Fazendo seus cartões...";
    try {
      const nome = NOMES.entender(nomeCompleto).nome;
      // o mimo escolhido (só vale com a caixinha do mimo aparecendo: com uma fralda ou a mamãe escolhendo)
      const mimoItem = caixaMimo.hidden ? "" : mimoMarcado();
      let pedido = { nome, chamado, telefone, tamanho, mimo: mimoItem };
      let repetido = false;
      if (PLANILHA.ligada) {
        // link: por onde a pessoa veio (convite, papai ou mamae); mimoItem: o mimo escolhido (vai pra planilha).
        // (mimos: o mesmo mimo pra cada tamanho aberto, que é o que a planilha lia antes de 26/12)
        const r = await PLANILHA.enviar({
          acao: "registrar", nome: nomeCompleto, chamado, telefone, tamanho, mimo: !!mimoItem, mimoItem, link: CHA.link,
          mimos: Object.fromEntries(CHA.fraldasAbertas.map((f) => [f.tamanho, mimoItem])),
          metas: PLANILHA.metas(), mensagens: CHA.mensagens.length,
        });
        if (r && r.erro === "completo") {
          pintarTamanhos(r.situacao);
          return avisar(`Ops! A fralda ${r.tamanho} acabou de completar 💙 Escolhe outra pra mim?`, $("#escolha-fralda"));
        }
        if (r && r.erro === "mudou") {
          pintarTamanhos(r.situacao);
          return avisar("A lista das fraldinhas mudou 💙 Escolhe uma pra mim?", $("#escolha-fralda"));
        }
        if (r && r.ok) {
          // o mimo que ficou na planilha: quem volta recebe o que escolheu da 1ª vez (true = leva mimo, sem saber qual)
          const mimoFicou = r.mimo ? r.mimoItem || (r.repetido ? true : mimoItem || true) : "";
          pedido = { ...pedido, tamanho: r.tamanho, semFralda: !!r.semFralda, pix: !!r.pix, numero: r.mensagem, mamaeEscolheu: r.mamaeEscolheu, mimo: mimoFicou };
          repetido = !!r.repetido;
          if (r.situacao) pintarTamanhos(r.situacao);
        }
      }
      if (pedido.tamanho === "-") pedido = { ...pedido, semFralda: true };
      if (pedido.tamanho === "pix") pedido = { ...pedido, pix: true };
      if (pedido.tamanho === "*") pedido = { ...pedido, tamanho: fraldaPara(telefone).tamanho, mamaeEscolheu: true };
      const dados = montarDados(pedido);
      const telas = [await CARTOES.recado(dados), await CARTOES.lembrete(dados)];
      const pngs = await Promise.all(telas.map((t) => new Promise((ok) => t.toBlob(ok, "image/png"))));
      mostrarResultado(dados, pngs, repetido);
      campoNome.value = nomeCompleto;
      campoTelefone.value = telefoneFormatado(telefone);
      try {
        localStorage.setItem(MEMORIA, JSON.stringify({ nome: nomeCompleto, telefone: telefoneFormatado(telefone), chamado, tamanho, mimo: mimoItem }));
      } catch (e2) {
        // sem memória: só não lembra na próxima vez
      }
    } catch (erro) {
      console.error(erro);
      avisar("Não consegui fazer os cartões. Tente de novo.");
    } finally {
      botaoGerar.disabled = false;
      botaoGerar.innerHTML = TEXTO_BOTAO;
    }
  });

  function mostrarResultado(d, pngs, repetido) {
    dadosAtuais = d;
    enderecos.forEach((u) => URL.revokeObjectURL(u));
    const base = `${LINK ? "noah" : "cha-do-noah"}-${semAcento(d.nome).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "cartao"}`;
    arquivos = [
      new File([pngs[0]], `${base}-${LINK ? "cartao-de-lembranca" : "recado"}.png`, { type: "image/png" }),
      new File([pngs[1]], `${base}-lembrete.png`, { type: "image/png" }),
    ];
    $("#img-recado").alt = LINK ? `Cartão de lembrança do ${CHA.bebe}` : `Cartão com o recado do ${CHA.bebe}`;
    enderecos = arquivos.map((a) => URL.createObjectURL(a));
    $("#img-recado").src = enderecos[0];
    $("#img-lembrete").src = enderecos[1];
    $("#baixar-recado").href = enderecos[0];
    $("#baixar-recado").download = arquivos[0].name;
    $("#baixar-lembrete").href = enderecos[1];
    $("#baixar-lembrete").download = arquivos[1].name;
    $("#resultado-titulo").textContent = `Prontinho, ${d.nome}!`;
    let leva;
    if (d.pix) leva = `Você escolheu mandar um pix para o ${CHA.bebe} 💙`;
    else if (!d.fralda) leva = LINK ? "As fraldas da lista já estão garantidas: não precisa mandar nada 💙" : "As fraldas da lista já estão garantidas: você vai levar só o seu abraço 💙";
    else {
      const fralda = `fralda ${d.fralda.tamanho} (${d.fralda.nome})${d.mimo ? ` + ${d.mimoItem || "um mimo"} 🎁` : ""}`;
      leva = d.mamaeEscolheu ? `A mamãe escolheu pra você: ${fralda}.` : `${LINK ? LINK.levar : "Você vai levar:"} ${fralda}.`;
    }
    $("#resultado-fralda").textContent = (repetido ? "Você já tinha feito seus cartões 💙 " : "") + leva;
    const quando = LINK ? LINK.para : `${d.dataExtenso.split(",")[0]}, ${CHA.data.split("-").reverse().slice(0, 2).join("/")}`;
    $("#lembrete-resumo").textContent = `${d.fralda ? `Fralda ${d.fralda.tamanho}` : d.pix ? `Pix para o ${CHA.bebe}` : "Seu abraço"}${d.mimo ? " + mimo" : ""} · ${quando}`;
    avisoResultado.textContent = "";
    $("#pix-resultado").hidden = !d.pix;
    // o ursinho do pix de baixo começa escondido (aparece no Copiar de novo, se a pessoa tocar)
    abracosDoPix.forEach((a) => {
      if (a.el.closest("#pix-resultado")) a.esconder();
      if (d.pix) a.preparar();
    });
    $("#pix-feito").hidden = false;
    $("#aulinhas").hidden = true;
    $("#aulinha-sorteada").hidden = true;
    botoesAulinha.forEach((b) => b.classList.remove("escolhida"));
    resultado.hidden = false;
    resultado.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  // as 2 fotos (o cartão e o lembrete) vão pro WhatsApp pelo "compartilhar" do celular;
  // onde não dá (alguns computadores), abre o WhatsApp com o recado em texto
  $("#compartilhar").addEventListener("click", async () => {
    avisoResultado.textContent = "";
    if (navigator.canShare && navigator.canShare({ files: arquivos })) {
      try {
        await navigator.share({ files: arquivos });
      } catch (erro) {
        if (erro && erro.name !== "AbortError") avisoResultado.textContent = "Não deu pra abrir o compartilhar. Use o Baixar e mande as fotos pelo WhatsApp.";
      }
      return;
    }
    // (o api.whatsapp.com e não o wa.me: o wa.me troca os emojis por "�" quando redireciona)
    window.open(`https://api.whatsapp.com/send?phone=55${dadosAtuais.telefone}&text=${encodeURIComponent(textoDoWhatsApp(dadosAtuais, location.href.split(/[?#]/)[0]))}`, "_blank", "noopener");
    avisoResultado.textContent = "Neste aparelho o WhatsApp só recebe o texto. Pra mandar as fotos, toque em Baixar e anexe na conversa.";
  });

  $("#outra").addEventListener("click", () => {
    resultado.hidden = true;
    form.reset();
    abracosDoPix.forEach((a) => a.esconder());
    mostrarPix();
    chamadoManualPara = "";
    atualizarPreviaOi();
    avisar("");
    window.scrollTo({ top: 0, behavior: "smooth" });
    campoNome.focus({ preventScroll: true });
  });
})();
