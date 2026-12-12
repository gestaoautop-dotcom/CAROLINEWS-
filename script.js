/* ============ EFEITO DE DIGITAÇÃO ============ */
(function () {
  const el = document.getElementById("typed-text");
  if (!el) return;

  function words() {
    const lang = window.CWSLanguage && window.CWSLanguage.current;
    if (lang === 'pt') return ['desenvolvedora.', 'designer.', 'criadora.', 'criativa.', 'uma artista.'];
    if (lang === 'es') return ['desarrolladora.', 'diseñadora.', 'creadora.', 'creativa.', 'una artista.'];
    return ['a developer.', 'a designer.', 'a creator.', 'creative.', 'an artist.'];
  }
  const typeSpeed = 65;     // ms por letra digitada
  const deleteSpeed = 35;    // ms por letra apagada
  const pauseAfterWord = 900;
  const pauseBeforeNext = 200;

  let wordIndex = 0;
  let charIndex = 0;
  let deleting = false;
  let timer;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  function later(delay) { timer = setTimeout(tick, delay); }

  function tick() {
    const current = words()[wordIndex];
    if (reducedMotion.matches) { el.textContent = words()[0]; return; }

    if (!deleting) {
      charIndex++;
      el.textContent = current.slice(0, charIndex);
      if (charIndex === current.length) {
        deleting = true;
        return later(pauseAfterWord);
      }
      return later(typeSpeed);
    }

    charIndex--;
    el.textContent = current.slice(0, charIndex);
    if (charIndex === 0) {
      deleting = false;
      wordIndex = (wordIndex + 1) % words().length;
      return later(pauseBeforeNext);
    }
    later(deleteSpeed);
  }

  tick();
  document.addEventListener('cws:languagechange', function () {
    clearTimeout(timer); charIndex = 0; deleting = false; wordIndex = 0; tick();
  });
})();

/* ============ NAVBAR: muda ao rolar ============ */
(function () {
  const nav = document.querySelector(".custom-nav");
  if (!nav) return;

  function onScroll() {
    nav.classList.toggle("nav-scrolled", window.scrollY > 60);
  }
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
})();

/* ============ NAVBAR: item ativo conforme a seção ============ */
(function () {
  const links = document.querySelectorAll(".navbar-nav .nav-link");
  const items = document.querySelectorAll(".navbar-nav .nav-item");

  links.forEach(function (link, i) {
    link.addEventListener("click", function () {
      items.forEach(function (li) { li.classList.remove("active"); });
      items[i].classList.add("active");

      // fecha o menu no mobile
      const menu = document.getElementById("navbarCollapse");
      if (menu && menu.classList.contains("show")) {
        bootstrap.Collapse.getOrCreateInstance(menu).hide();
      }
    });
  });
})();
