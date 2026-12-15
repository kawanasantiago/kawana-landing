/* Kawana Santiago — landing interactions */
(function () {
  "use strict";

  /* ---- Sticky nav state ---- */
  var nav = document.querySelector(".nav");
  function onScroll() {
    if (!nav) return;
    if (window.scrollY > 40) nav.classList.add("scrolled");
    else nav.classList.remove("scrolled");
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---- Mobile menu ---- */
  var burger = document.querySelector(".nav__burger");
  if (burger) {
    burger.addEventListener("click", function () {
      nav.classList.toggle("open");
    });
    nav.querySelectorAll(".nav__links a, .nav__cta").forEach(function (a) {
      a.addEventListener("click", function () { nav.classList.remove("open"); });
    });
  }

  /* ---- Scroll reveal ---- */
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var revealEls = document.querySelectorAll(".reveal");

  function showAll() {
    revealEls.forEach(function (el) { el.classList.add("in"); });
  }

  if (reduce || !("IntersectionObserver" in window)) {
    // No animation path: leave content visible (default state), don't hide.
    showAll();
  } else {
    // Confirmed we can animate: opt into the hidden start-state via html.js-anim.
    document.documentElement.classList.add("js-anim");
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add("in");
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.08, rootMargin: "0px 0px -6% 0px" });
    revealEls.forEach(function (el) { io.observe(el); });

    // Reveal anything already in (or above) the viewport on load — covers the
    // case where the observer is slow or never fires for in-view elements.
    function revealInView() {
      var vh = window.innerHeight || document.documentElement.clientHeight;
      revealEls.forEach(function (el) {
        if (el.classList.contains("in")) return;
        var r = el.getBoundingClientRect();
        if (r.top < vh * 0.96) { el.classList.add("in"); io.unobserve(el); }
      });
    }
    requestAnimationFrame(revealInView);
    window.addEventListener("scroll", revealInView, { passive: true });

    // Fail-safe: if the observer never delivers (some scaled/offscreen iframes),
    // un-hide everything so the page is never blank.
    setTimeout(showAll, 1200);
  }

  /* ---- FAQ accordion ---- */
  document.querySelectorAll(".faq__item").forEach(function (item) {
    var q = item.querySelector(".faq__q");
    var a = item.querySelector(".faq__a");
    q.addEventListener("click", function () {
      var isOpen = item.classList.contains("open");
      document.querySelectorAll(".faq__item.open").forEach(function (other) {
        if (other !== item) {
          other.classList.remove("open");
          other.querySelector(".faq__a").style.maxHeight = null;
        }
      });
      if (isOpen) {
        item.classList.remove("open");
        a.style.maxHeight = null;
      } else {
        item.classList.add("open");
        a.style.maxHeight = a.scrollHeight + "px";
      }
    });
  });
  window.addEventListener("resize", function () {
    var open = document.querySelector(".faq__item.open .faq__a");
    if (open) open.style.maxHeight = open.scrollHeight + "px";
  });

  /* ---- Year ---- */
  var y = document.getElementById("year");
  if (y) y.textContent = new Date().getFullYear();
})();

/* Acréscimos: campanha, WhatsApp, medição e cookies */
(function () {
  "use strict";
  var WA = "https://wa.me/5515996221336?text=";

  /* ---- Campanha de origem (utm_campaign), guardada na sessão ---- */
  var camp = null;
  try {
    camp = new URLSearchParams(window.location.search).get("utm_campaign");
    if (camp) sessionStorage.setItem("ks_camp", camp);
    else camp = sessionStorage.getItem("ks_camp");
  } catch (e) {}

  /* ---- Páginas-ponte: mensagem A ou B conforme a campanha ---- */
  document.querySelectorAll("[data-msg-a]").forEach(function (a) {
    var isB = camp && /-b-/.test(camp);
    var msg = isB ? a.getAttribute("data-msg-b") : a.getAttribute("data-msg-a");
    if (msg) a.setAttribute("href", WA + encodeURIComponent(msg));
  });

  /* ---- Medição: clique em qualquer link de WhatsApp ---- */
  document.addEventListener("click", function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href*="wa.me"]') : null;
    if (!a || typeof window.gtag !== "function") return;
    window.gtag("event", "clique_whatsapp", {
      pagina: window.location.pathname,
      campanha: camp || "organico",
      transport_type: "beacon"
    });
  }, true);

  /* ---- Aviso de cookies (LGPD) com modo de consentimento do Google ---- */
  function setConsent(granted) {
    try { localStorage.setItem("ks_consent", granted ? "granted" : "denied"); } catch (e) {}
    if (typeof window.gtag === "function") {
      var v = granted ? "granted" : "denied";
      window.gtag("consent", "update", { ad_storage: v, ad_user_data: v, ad_personalization: v, analytics_storage: v });
    }
  }
  function showBanner() {
    if (document.querySelector(".cookie")) return;
    var box = document.createElement("div");
    box.className = "cookie";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-label", "Aviso de cookies");
    box.innerHTML = '<p>Usamos cookies para medir as visitas ao site e o resultado dos anúncios. Você pode aceitar ou recusar. Saiba mais na <a href="/politica-de-privacidade">Política de privacidade</a>.</p>' +
      '<div class="cookie__actions"><button type="button" class="cookie__no">Recusar</button><button type="button" class="cookie__yes">Aceitar</button></div>';
    document.body.appendChild(box);
    box.querySelector(".cookie__yes").addEventListener("click", function () { setConsent(true); box.remove(); });
    box.querySelector(".cookie__no").addEventListener("click", function () { setConsent(false); box.remove(); });
  }
  var stored = null;
  try { stored = localStorage.getItem("ks_consent"); } catch (e) {}
  if (!stored) showBanner();
  document.querySelectorAll("[data-cookie-prefs]").forEach(function (a) {
    a.addEventListener("click", function (e) { e.preventDefault(); showBanner(); });
  });
})();

/* Movimento e interações */
(function () {
  "use strict";
  var WA = "https://wa.me/5515996221336?text=";
  var reduce = false;
  try { reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}

  /* ---- Barra de progresso, parallax do monograma e linha do tempo ---- */
  var bar = document.querySelector(".progress");
  var mono = document.querySelector(".hero__bg-mono");
  var tl = document.querySelector(".tl");
  var fill = tl ? tl.querySelector(".tl__fill") : null;
  var items = tl ? tl.querySelectorAll(".tl__item") : [];
  var ticking = false;
  function frame() {
    ticking = false;
    var y = window.scrollY || 0;
    var h = document.documentElement.scrollHeight - window.innerHeight;
    if (bar) bar.style.transform = "scaleX(" + (h > 0 ? Math.min(1, y / h) : 0) + ")";
    if (mono && !reduce && y < window.innerHeight * 1.5) mono.style.transform = "translateY(calc(-50% + " + (y * 0.18) + "px))";
    if (tl && fill) {
      var r = tl.getBoundingClientRect();
      var mid = window.innerHeight * 0.6;
      var p = Math.max(0, Math.min(1, (mid - r.top) / r.height));
      fill.style.transform = "scaleY(" + p + ")";
      items.forEach(function (it) {
        var ir = it.getBoundingClientRect();
        it.classList.toggle("on", ir.top < mid);
      });
    }
  }
  function onScroll() { if (!ticking) { ticking = true; window.requestAnimationFrame(frame); } }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  frame();

  /* ---- Números que contam ---- */
  var nums = document.querySelectorAll("[data-count]");
  function countUp(el) {
    var target = parseInt(el.getAttribute("data-count"), 10) || 0;
    if (reduce) { el.textContent = target; return; }
    var t0 = null;
    function step(t) {
      if (!t0) t0 = t;
      var k = Math.min(1, (t - t0) / 1400);
      el.textContent = Math.round(target * (1 - Math.pow(1 - k, 3)));
      if (k < 1) window.requestAnimationFrame(step);
    }
    window.requestAnimationFrame(step);
  }
  if (nums.length && "IntersectionObserver" in window) {
    var cio = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { countUp(e.target); cio.unobserve(e.target); } });
    }, { threshold: 0.6 });
    nums.forEach(function (n) { cio.observe(n); });
  } else nums.forEach(function (n) { n.textContent = n.getAttribute("data-count"); });

  /* ---- Troca suave do conteúdo do painel ---- */
  function swap(box, fn) {
    if (!box || reduce) { fn(); return; }
    box.classList.add("out");
    setTimeout(function () { fn(); box.classList.remove("out"); }, 220);
  }

  /* ---- Seletor de fase (Defesa no CRM) ---- */
  var fase = document.querySelector("[data-fase]");
  if (fase) {
    var chips = fase.querySelectorAll(".chip");
    var box = fase.querySelector(".panel__swap");
    var pt = fase.querySelector(".panel__t"), pd = fase.querySelector(".panel__d"),
        pn = fase.querySelector(".panel__now span"), pb = fase.querySelector(".panel .btn");
    function pick(c, anim) {
      chips.forEach(function (x) { x.setAttribute("aria-pressed", x === c ? "true" : "false"); });
      var apply = function () {
        pt.textContent = c.getAttribute("data-t");
        pd.textContent = c.getAttribute("data-d");
        pn.textContent = c.getAttribute("data-now");
        pb.setAttribute("href", WA + encodeURIComponent(c.getAttribute("data-msg")));
      };
      anim ? swap(box, apply) : apply();
    }
    chips.forEach(function (c) { c.addEventListener("click", function () { pick(c, true); }); });
    if (chips[0]) pick(chips[0], false);
  }

  /* ---- Checklist (Jurídico para Médicos) ---- */
  var chk = document.querySelector("[data-check]");
  if (chk) {
    var cs = chk.querySelectorAll(".chip");
    var cnt = chk.querySelector(".panel__count b");
    var msg = chk.querySelector(".panel__d");
    var btn = chk.querySelector(".panel .btn");
    var box2 = chk.querySelector(".panel__swap");
    var texts = [
      "Toque nas situações que já fizeram parte da sua rotina.",
      "Situações assim aparecem em qualquer rotina médica, e quase sempre chegam sem aviso. Ter com quem falar antes muda o desfecho.",
      "Você já convive com riscos frequentes, e provavelmente resolve tudo sozinho, entre um atendimento e outro. O acompanhamento existe para isso.",
      "Você carrega uma carga jurídica grande sozinho. Não precisa ser assim: cada uma dessas situações tem uma resposta técnica."
    ];
    function upd() {
      var n = chk.querySelectorAll('.chip[aria-pressed="true"]').length;
      swap(box2, function () {
        cnt.textContent = n;
        msg.textContent = texts[n === 0 ? 0 : n <= 2 ? 1 : n <= 4 ? 2 : 3];
        var m = n ? "Olá, Dra. Kawana. Vim pelo site, me reconheci em " + n + " das situações e gostaria de conhecer o Jurídico para Médicos." : "Olá, Dra. Kawana. Vim pelo site e gostaria de conhecer o Jurídico para Médicos.";
        btn.setAttribute("href", WA + encodeURIComponent(m));
      });
    }
    cs.forEach(function (c) {
      c.addEventListener("click", function () {
        c.setAttribute("aria-pressed", c.getAttribute("aria-pressed") === "true" ? "false" : "true");
        upd();
      });
    });
  }

  /* ---- Simulador de tempo especial: organiza as respostas para a análise ---- */
  var sim = document.querySelector("[data-sim]");
  if (sim) {
    var range = sim.querySelector("#sim-anos");
    var total = sim.querySelector("#sim-total");
    var pre = sim.querySelector("#sim-pre");
    var yrs = sim.querySelector(".sim__years b");
    var sbtn = sim.querySelector(".sim__cta .btn");
    var st = { need: 25, adq: "nao", sexo: "f", tipo: "" };
    var FAT = { 25: { m: 1.4, f: 1.2 }, 20: { m: 1.75, f: 1.5 }, 15: { m: 2.33, f: 2 } };
    function anos(n) { return n === 1 ? "1 ano" : String(n).replace(".", ",") + " anos"; }
    function setRes(k, t) { var el = sim.querySelector('[data-res="' + k + '"]'); if (el) el.textContent = t; }
    function tipoAtual() {
      var c = sim.querySelector('.chip[data-group="need"][aria-pressed="true"] > span:last-child');
      return c ? c.textContent.split(" · ")[0].toLowerCase() : "";
    }
    function calc() {
      var y = parseInt(range.value, 10) || 0;
      pre.max = y;
      if ((parseInt(pre.value, 10) || 0) > y) pre.value = y;
      total.min = y;
      if ((parseInt(total.value, 10) || 0) < y) total.value = y;
      var t = parseInt(total.value, 10) || 0, p0 = parseInt(pre.value, 10) || 0;
      yrs.textContent = y;
      sim.querySelectorAll("[data-out]").forEach(function (o) { o.textContent = sim.querySelector("#" + o.getAttribute("data-out")).value; });

      setRes("esp", y > 0 ? "Você informou " + anos(y) + " em atividade especial. A análise confere cada período no PPP, nos laudos e no CNIS, inclusive vínculos que hoje não aparecem como especiais." :
        "Indique seus anos de atividade especial. Se não souber o número exato, faça uma estimativa: a análise confere depois.");
      var f = (FAT[st.need] || FAT[25])[st.sexo];
      if (p0 > 0) {
        var extra = Math.round(p0 * (f - 1) * 10) / 10;
        setRes("conv", "Os " + anos(p0) + " especiais até 13/11/2019 podem render cerca de " + anos(extra) + " a mais de tempo comum (fator " + String(f).replace(".", ",") + "), o que pode antecipar a sua aposentadoria.");
      } else setRes("conv", "Períodos especiais trabalhados até 13/11/2019 podem ser convertidos em tempo comum com acréscimo. A análise verifica as datas de cada vínculo.");
      setRes("adq", st.adq === "sim" ? "Se o tempo especial já estava completo em 13/11/2019, podem valer as regras anteriores à reforma, que costumam ter um cálculo mais vantajoso." :
        "A análise verifica se algum requisito já estava cumprido antes de 13/11/2019, o que pode garantir regras mais vantajosas.");
      setRes("alt", "Além da aposentadoria especial, a análise compara as regras de transição e a aposentadoria por idade para encontrar a mais vantajosa para você.");
      setRes("car", "Com " + anos(t) + " de contribuição informados, a análise confere no CNIS as 180 contribuições exigidas e inclui vínculos que não aparecem no extrato.");

      var tipo = tipoAtual();
      var m = "Olá, Dra. Kawana. Vim pelo site e fiz a simulação de aposentadoria. Tenho cerca de " + anos(y) + " de atividade especial" +
        (tipo ? " (" + tipo + ")" : "") + ", sendo " + anos(p0) + " até 13/11/2019, e " + anos(t) + " de contribuição no total" +
        (st.adq === "sim" ? ". Acredito que o tempo especial já estava completo em 13/11/2019" : "") + ". Gostaria de agendar a análise do meu caso.";
      sbtn.setAttribute("href", WA + encodeURIComponent(m));
    }
    sim.querySelectorAll(".chip[data-group]").forEach(function (a) {
      a.addEventListener("click", function () {
        var g = a.getAttribute("data-group");
        sim.querySelectorAll('.chip[data-group="' + g + '"]').forEach(function (x) { x.setAttribute("aria-pressed", x === a ? "true" : "false"); });
        st[g] = g === "need" ? (parseInt(a.getAttribute("data-val"), 10) || 25) : a.getAttribute("data-val");
        calc();
      });
    });
    [range, total, pre].forEach(function (r) { r.addEventListener("input", calc); });
    calc();
  }

  /* ---- Botão flutuante acima do aviso de cookies ---- */
  function cookieOffset() {
    var ck = document.querySelector(".cookie");
    if (ck) { document.body.classList.add("has-cookie"); document.body.style.setProperty("--cookie-h", ck.offsetHeight + "px"); }
    else document.body.classList.remove("has-cookie");
  }
  cookieOffset();
  if ("MutationObserver" in window) new MutationObserver(cookieOffset).observe(document.body, { childList: true });
})();

/* Botão flutuante some enquanto o botão principal da abertura está visível */
(function () {
  var fl = document.querySelector(".wa-float");
  var heroBtn = document.querySelector(".hero__actions .btn, .hero .btn");
  if (!fl || !heroBtn || !("IntersectionObserver" in window)) return;
  new IntersectionObserver(function (es) {
    es.forEach(function (e) { fl.classList.toggle("is-hidden", e.isIntersecting); });
  }, { threshold: 0.2 }).observe(heroBtn);
})();
