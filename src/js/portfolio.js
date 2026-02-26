// ========================================
// Portfolio Page — Gallery & Lightbox
// ========================================

const galleryData = [
  { id: 1, title: 'Portrait Session', category: 'portraits', image: '/images/IMG_0152.jpg', description: 'A captivating portrait session' },
  { id: 2, title: 'Golden Hour', category: 'portraits', image: '/images/IMG_0168.jpg', description: 'Warm tones in the golden hour', tall: true },
  { id: 3, title: 'Studio Portrait', category: 'portraits', image: '/images/IMG_0193.jpg', description: 'Crisp studio lighting at its finest' },
  { id: 4, title: 'Outdoor Shoot', category: 'nature', image: '/images/IMG_0220.jpg', description: 'Natural beauty in every frame' },
  { id: 5, title: 'Creative Vision', category: 'commercial', image: '/images/IMG_0342.jpg', description: 'Bold commercial imagery', wide: true },
  { id: 6, title: 'Artistic Edit', category: 'portraits', image: '/images/IMG_0347-Edit.jpg', description: 'Fine-art retouching and style' },
  { id: 7, title: 'Classic Portrait', category: 'portraits', image: '/images/IMG_0347.jpg', description: 'Timeless portrait photography' },
  { id: 8, title: 'Event Highlight', category: 'events', image: '/images/IMG_0491.jpg', description: 'Candid moments at their best', tall: true },
  { id: 9, title: 'Event Coverage', category: 'events', image: '/images/IMG_0495.jpg', description: 'Full event documentation', wide: true },
  { id: 10, title: 'Wedding Ceremony', category: 'weddings', image: '/images/IMG_0614.jpg', description: 'Love captured in every detail' },
  { id: 11, title: 'Wedding Moments', category: 'weddings', image: '/images/IMG_8286.jpg', description: 'The magic of the big day' },
  { id: 12, title: 'Celebration', category: 'weddings', image: '/images/IMG_8293--n.jpg', description: 'Joy, laughter, and togetherness', tall: true },
  { id: 13, title: 'Nature Walk', category: 'nature', image: '/images/IMG_9399-2.jpg', description: 'Serene landscapes and light' },
  { id: 14, title: 'Scenic Edit', category: 'nature', image: '/images/IMG_9473-Edit.jpg', description: 'Dramatic post-processed scenery', wide: true },
];

let currentFilter = 'all';
let lightboxIndex = -1;

function renderGallery(filter = 'all') {
  const grid = document.getElementById('galleryGrid');
  if (!grid) return;

  const filtered = filter === 'all' ? galleryData : galleryData.filter(item => item.category === filter);

  grid.innerHTML = '';
  filtered.forEach((item, index) => {
    const el = document.createElement('div');
    el.className = `gallery-item${item.tall ? ' tall' : ''}${item.wide ? ' wide' : ''}`;
    el.style.animationDelay = `${index * 0.05}s`;
    el.dataset.index = galleryData.indexOf(item);
    el.innerHTML = `
      <div class="gallery-item-bg">
        <img src="${item.image}" alt="${item.title}" loading="lazy" style="width:100%; height:100%; object-fit:cover; display:block;" />
      </div>
      <div class="gallery-item-overlay">
        <span>${item.category}</span>
        <h3>${item.title}</h3>
      </div>
    `;
    el.addEventListener('click', () => openLightbox(galleryData.indexOf(item)));
    grid.appendChild(el);
  });
}

// Lightbox
function openLightbox(index) {
  lightboxIndex = index;
  const item = galleryData[index];
  if (!item) return;

  const overlay = document.createElement('div');
  overlay.className = 'lightbox-overlay';
  overlay.id = 'lightboxOverlay';
  overlay.innerHTML = `
    <button class="lightbox-close" aria-label="Close lightbox">&times;</button>
    <button class="lightbox-nav lightbox-prev" aria-label="Previous image">‹</button>
    <div style="text-align:center; padding: 40px; display:flex; flex-direction:column; align-items:center; justify-content:center; height:100%;">
      <img src="${item.image}" alt="${item.title}" style="max-width:90vw; max-height:75vh; border-radius:12px; object-fit:contain; box-shadow: 0 20px 60px rgba(0,0,0,0.5);" />
      <h3 style="margin-top:20px; font-size:20px;">${item.title}</h3>
      <p style="color:var(--color-text-secondary); margin-top:8px;">${item.description}</p>
    </div>
    <button class="lightbox-nav lightbox-next" aria-label="Next image">›</button>
  `;

  overlay.querySelector('.lightbox-close').addEventListener('click', closeLightbox);
  overlay.querySelector('.lightbox-prev').addEventListener('click', (e) => { e.stopPropagation(); navigateLightbox(-1); });
  overlay.querySelector('.lightbox-next').addEventListener('click', (e) => { e.stopPropagation(); navigateLightbox(1); });
  overlay.addEventListener('click', (e) => { if (e.target === overlay) closeLightbox(); });

  document.body.appendChild(overlay);
  document.body.style.overflow = 'hidden';
}

function closeLightbox() {
  const overlay = document.getElementById('lightboxOverlay');
  if (overlay) {
    overlay.remove();
    document.body.style.overflow = '';
  }
}

function navigateLightbox(direction) {
  closeLightbox();
  lightboxIndex = (lightboxIndex + direction + galleryData.length) % galleryData.length;
  openLightbox(lightboxIndex);
}

// Keyboard navigation
document.addEventListener('keydown', (e) => {
  if (document.getElementById('lightboxOverlay')) {
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') navigateLightbox(-1);
    if (e.key === 'ArrowRight') navigateLightbox(1);
  }
});

// Filter tabs
document.addEventListener('DOMContentLoaded', () => {
  const tabs = document.querySelectorAll('.filter-tab');
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      currentFilter = tab.dataset.filter;
      renderGallery(currentFilter);
    });
  });

  renderGallery();
});
