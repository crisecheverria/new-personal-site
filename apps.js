// Shared by the app pages (/titan, /benji).
(() => {
  // A hairline under the top bar once the page has scrolled.
  const bar = document.querySelector('.topbar');
  const onScroll = () => bar && bar.classList.toggle('scrolled', scrollY > 8);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Sections fade up as they come into view.
  const items = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }, { rootMargin: '0px 0px -8% 0px' });
    items.forEach((el) => io.observe(el));
  } else {
    items.forEach((el) => el.classList.add('in'));
  }

  // When the releases repo is public, add the version and size under the
  // download buttons. While it is private this finds nothing and the page
  // stays as written.
  const repo = document.body.dataset.releases;
  const dmg = document.body.dataset.dmg;
  if (!repo || !dmg) return;
  fetch(`https://api.github.com/repos/${repo}/releases/latest`, { headers: { Accept: 'application/vnd.github+json' } })
    .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
    .then((release) => {
      const asset = (release.assets || []).find((a) => a.name === dmg);
      if (!asset) return;
      const version = release.tag_name.replace(/^.*v(?=\d)/, '');
      const mb = Math.round(asset.size / 1048576);
      document.querySelectorAll('[data-version]').forEach((el) => {
        el.textContent = `Version ${version} · ${mb} MB · `;
        el.hidden = false;
      });
    })
    .catch(() => {});
})();
