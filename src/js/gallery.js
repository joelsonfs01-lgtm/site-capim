// Vitrine: uma fotografia por tema, sempre três cartões.
const grid = document.getElementById('spaGalleryGrid');
const status = document.getElementById('galleryStatus');
const labels = { ambientes: 'Ambiente', atendimentos: 'Atendimento', detalhes: 'Momentos' };
const validImage = value => typeof value === 'string' && /^\/galeria\/(?:thumbs\/)?[\w-]+\.(?:jpe?g|png|webp|avif)$/i.test(value);
async function showFeaturedPhotos() {
  if (!grid) return;
  try {
    const response = await fetch('/galeria/fotos.json', { cache: 'no-cache' });
    if (!response.ok) throw Error('Galeria indisponível');
    const manifest = await response.json();
    if (!Array.isArray(manifest)) throw Error('Formato inválido');
    const order = ['ambientes', 'atendimentos', 'detalhes'];
    const featured = order.map(category => manifest.find(p => p && p.featured === true && p.category === category && validImage(p.src) &&
      typeof p.alt === 'string' && p.alt.trim())).filter(Boolean);
    if (!featured.length) throw Error('Seleção de capa vazia');
    grid.replaceChildren();
    for (const photo of featured) {
      const card = document.createElement('a');
      card.className = 'spa-gallery-photo';
      card.href = '/galeria.html#' + photo.category;
      card.setAttribute('aria-label', photo.title + '. Conhecer o álbum ' + labels[photo.category]);
      const image = document.createElement('img');
      image.src = validImage(photo.thumb) ? photo.thumb : photo.src;
      image.alt = photo.alt;
      image.loading = 'lazy'; image.decoding = 'async';
      image.addEventListener('error', () => { image.replaceWith(Object.assign(document.createElement('span'), { className: 'spa-gallery-image-unavailable', textContent: 'Foto temporariamente indisponível' })); }, { once: true });
      const caption = document.createElement('div'); caption.className = 'spa-gallery-caption';
      const label = document.createElement('span'); label.textContent = labels[photo.category];
      caption.append(label); card.append(image, caption); grid.append(card);
    }
    if (status) status.textContent = '';
  } catch {
    grid.replaceChildren(Object.assign(document.createElement('p'), { className: 'spa-gallery-loading', textContent: 'Conheça nossas experiências na galeria completa.' }));
    if (status) status.textContent = '';
  }
}
showFeaturedPhotos();
