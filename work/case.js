/* Loads the live-site preview only when asked, so the page stays light. */
(function () {
  const open = document.querySelector('[data-preview-open]');
  const box = document.getElementById('case-preview');
  if (!open || !box) return;
  const frame = box.querySelector('.case-preview-frame');
  open.addEventListener('click', function () {
    if (!frame.querySelector('iframe')) {
      const iframe = document.createElement('iframe');
      iframe.src = frame.dataset.src;
      iframe.title = open.textContent.trim();
      iframe.loading = 'lazy';
      iframe.referrerPolicy = 'no-referrer';
      iframe.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-popups allow-forms');
      frame.appendChild(iframe);
    }
    box.hidden = false;
    open.setAttribute('aria-expanded', 'true');
    box.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  });
  box.querySelector('[data-preview-close]').addEventListener('click', function () {
    box.hidden = true;
    open.setAttribute('aria-expanded', 'false');
    open.focus();
  });
  box.querySelectorAll('[data-preview-mode]').forEach(function (button) {
    button.addEventListener('click', function () {
      box.querySelectorAll('[data-preview-mode]').forEach(function (b) { b.setAttribute('aria-pressed', String(b === button)); });
      box.classList.toggle('is-mobile', button.dataset.previewMode === 'mobile');
    });
  });
})();
