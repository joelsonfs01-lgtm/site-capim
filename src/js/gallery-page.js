// Galeria dedicada. As fotos e seus temas são controlados por /public/galeria/fotos.json.
const categories = {
  ambientes: { label: 'Ambiente', empty: 'Em breve, mais fotografias dos nossos espaços.' },
  atendimentos: { label: 'Atendimento', empty: 'Em breve, novos registros dos nossos atendimentos.' },
  detalhes: { label: 'Momentos', empty: 'Em breve, novos detalhes do nosso Spa.' }
};
const isImage = value => typeof value === 'string'
  && /^\/galeria\/(?:thumbs\/)?[a-zA-Z0-9_-]+\.(?:jpe?g|png|webp|avif)$/i.test(value);
const lightbox = document.getElementById('albumLightbox');
const lightboxImage = lightbox?.querySelector('[data-lightbox-image]');
const lightboxCategory = lightbox?.querySelector('[data-lightbox-category]');
const lightboxTitle = lightbox?.querySelector('[data-lightbox-title]');
const lightboxCount = lightbox?.querySelector('[data-lightbox-count]');
const albums = new Map();
let currentList = [];
let currentIndex = -1;
let previousFocus = null;
function updateLightbox() {
  const photo = currentList[currentIndex];
  if (!photo || !lightboxImage) return;
  lightboxImage.src = photo.src;
  lightboxImage.alt = photo.alt;
  lightboxCategory.textContent = categories[photo.category].label;
  lightboxTitle.textContent = photo.title;
  lightboxCount.textContent = (currentIndex + 1) + ' / ' + currentList.length;
}
function openLightbox(list, index) {
  if (!lightbox || !list[index]) return;
  previousFocus = document.activeElement;
  currentList = list;
  currentIndex = index;
  updateLightbox();
  lightbox.hidden = false;
  lightbox.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  lightbox.querySelector('[data-lightbox-close]').focus();
}
function closeLightbox() {
  if (!lightbox || lightbox.hidden) return;
  lightbox.hidden = true;
  lightbox.setAttribute('aria-hidden', 'true');
  lightboxImage.removeAttribute('src');
  document.body.style.overflow = '';
  previousFocus?.focus?.();
  currentIndex = -1;
}
function navigate(direction) {
  if (currentIndex < 0 || !currentList.length) return;
  currentIndex = (currentIndex + direction + currentList.length) % currentList.length;
  updateLightbox();
}
lightbox?.querySelector('[data-lightbox-close]')?.addEventListener('click', closeLightbox);
lightbox?.querySelector('[data-lightbox-prev]')?.addEventListener('click', () => navigate(-1));
lightbox?.querySelector('[data-lightbox-next]')?.addEventListener('click', () => navigate(1));
lightbox?.addEventListener('click', event => { if (event.target === lightbox) closeLightbox(); });
document.addEventListener('keydown', event => {
  if (lightbox?.hidden !== false) return;
  if (event.key === 'Escape') closeLightbox();
  if (event.key === 'ArrowLeft') navigate(-1);
  if (event.key === 'ArrowRight') navigate(1);
  if (event.key === 'Tab') {
    const controls = [...lightbox.querySelectorAll('button')];
    const first = controls[0], last = controls[controls.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  }
});
function createCard(photo, list, index) {
  const figure = document.createElement('figure');
  figure.className = 'full-album-card';
  const button = document.createElement('button');
  button.type = 'button';
  button.setAttribute('aria-label', 'Ampliar: ' + photo.title);
  const image = document.createElement('img');
  image.src = isImage(photo.thumb) ? photo.thumb : photo.src;
  image.alt = photo.alt;
  image.loading = 'lazy';
  image.decoding = 'async';
  image.addEventListener('error', () => {
    const fallback = document.createElement('span');
    fallback.className = 'album-empty';
    fallback.textContent = 'Imagem indisponível';
    image.replaceWith(fallback);
  }, { once: true });
  button.append(image);
  button.addEventListener('click', () => openLightbox(list, index));
  const caption = document.createElement('figcaption');
  const label = document.createElement('span');
  label.textContent = categories[photo.category].label;
  const title = document.createElement('h3');
  title.textContent = photo.title;
  caption.append(label, title);
  figure.append(button, caption);
  return figure;
}
async function initializeGallery() {
  const year = document.getElementById('albumYear');
  if (year) year.textContent = String(new Date().getFullYear());
  try {
    const response = await fetch('/galeria/fotos.json', { cache: 'no-cache' });
    if (!response.ok) throw Error('Imagens indisponíveis');
    const manifest = await response.json();
    if (!Array.isArray(manifest)) throw Error('Manifesto inválido');
    const photos = manifest.filter(p => p && isImage(p.src) && Object.hasOwn(categories, p.category)
      && typeof p.alt === 'string' && p.alt.trim() && typeof p.title === 'string' && p.title.trim()).slice(0, 200);
    document.querySelectorAll('[data-gallery-album]').forEach(section => {
      const category = section.dataset.galleryAlbum;
      const grid = section.querySelector('[data-album-grid]');
      const more = section.querySelector('[data-album-more]');
      const list = photos.filter(p => p.category === category);
      if (!grid || !more || !categories[category]) return;
      let count = 0;
      const renderMore = () => {
        const next = Math.min(count + 6, list.length);
        for (let index = count; index < next; index++) grid.append(createCard(list[index], list, index));
        count = next;
        more.hidden = count >= list.length;
      };
      grid.replaceChildren();
      if (!list.length) {
        const message = document.createElement('p');
        message.className = 'album-empty';
        message.textContent = categories[category].empty;
        grid.append(message);
        more.hidden = true;
      } else {
        renderMore();
        more.addEventListener('click', renderMore);
      }
      albums.set(category, list);
    });
  } catch {
    document.querySelectorAll('[data-album-grid]').forEach(grid => {
      const message = document.createElement('p');
      message.className = 'album-empty';
      message.textContent = 'Não foi possível carregar as fotografias agora.';
      grid.replaceChildren(message);
    });
  }
}
initializeGallery();
