let legalTexts = {};
let infoData = {};
let galleryData = {};
const activitiesStore = new Map();

function sanitizeHTML(str) {
  const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#x27;' };
  return str.replace(/[&<>"']/g, function(m) { return map[m]; });
}

function plainToHTML(text) {
  const result = document.createDocumentFragment();
  const blocks = text.split('\n\n');
  for (const block of blocks) {
    const trimmed = block.trim();
    if (!trimmed) continue;
    const lines = trimmed.split('\n');
    if (lines.some(l => l.startsWith('- '))) {
      const ul = document.createElement('ul');
      ul.className = 'list-disc pl-6 mt-4';
      for (const line of lines) {
        if (line.startsWith('- ')) {
          const li = document.createElement('li');
          li.textContent = line.slice(2);
          li.className = 'mb-1';
          ul.appendChild(li);
        }
      }
      result.appendChild(ul);
    } else {
      const p = document.createElement('p');
      p.textContent = trimmed;
      p.className = 'mb-4';
      result.appendChild(p);
    }
  }
  return result;
}

function thumbnailPath(src) {
  return src.replace(/^\/?assets\/images\//, "assets/images/thumbnails/");
}

function createImgElement(src, alt, className, imagesList = null, index = 0) {
  const img = document.createElement("img");
  img.src = thumbnailPath(src);
  img.dataset.fullsrc = src;
  img.alt = alt || "";
  if (className) img.className = className;
  img.classList.add("cursor-pointer");
  img.addEventListener("click", function () {
    openImageModal({ src: img.dataset.fullsrc, alt: img.alt, title: img.alt || "", desc: "" }, imagesList, index);
  });
  if (className && className.indexOf("gallery-modal-img") !== -1) {
    const wrapper = document.createElement("div");
    wrapper.className = "gallery-modal-img-wrapper";
    wrapper.appendChild(img);
    return wrapper;
  }
  return img;
}

const categoryConfig = {
    senderismo: { bg: 'bg-blue-100', text: 'text-blue-800', label: 'Senderismo' },
    gastronomia: { bg: 'bg-green-100', text: 'text-green-800', label: 'Gastronomía' },
    cultura: { bg: 'bg-purple-100', text: 'text-purple-800', label: 'Cultura' },
    festividades: { bg: 'bg-red-100', text: 'text-red-800', label: 'Festividades' }
};

fetch('data/datos.json')
    .then(response => response.json())
    .then(data => {
        legalTexts = data.legalTexts;
        infoData = data.infoData;
        galleryData = data.galleryData;

        const mapPoints = data.placeData.filter(p => p.coords) || [];
        const interestColumn = document.getElementById('interestColumn');
        if (interestColumn && mapPoints.length) {
            const ul = interestColumn.querySelector('ul');
            ul.className = "grid grid-cols-2 gap-1 md:block";
            ul.textContent = '';
            mapPoints.forEach(point => {
                const li = document.createElement('li');
                li.className = 'flex items-center gap-1 py-1 px-1 text-xs md:py-2 md:px-2 md:text-sm bg-white rounded shadow-sm cursor-pointer hover:bg-primary hover:text-white transition-colors';
                li.setAttribute('data-coords', point.coords);
                li.setAttribute('data-description', point.description);
                li.setAttribute('data-image', point.image);
                const icon = document.createElement('i');
                icon.className = (point.icon || 'ri-map-pin-line') + ' text-base md:text-lg mr-1';
                li.appendChild(icon);
                const span = document.createElement('span');
                span.textContent = point.name;
                li.appendChild(span);
                ul.appendChild(li);
            });
        }

        const destacados = data.placeData.filter(p => p.image && p.featured) || [];
        const carousel = document.getElementById('carousel');
        const indicatorsContainer = document.getElementById('carouselIndicators');
        if (carousel && destacados.length) {
            carousel.textContent = '';
            indicatorsContainer.textContent = '';
            destacados.forEach(destacado => {
                const slideDiv = document.createElement('div');
                slideDiv.className = 'min-w-full flex-shrink-0 destacado-slide';
                const innerDiv = document.createElement('div');
                innerDiv.className = 'relative h-[500px] cursor-pointer';
                const img = document.createElement('img');
                img.src = destacado.image || '';
                img.alt = destacado.name || '';
                img.className = 'w-full h-full object-cover object-top';
                innerDiv.appendChild(img);
                const overlay = document.createElement('div');
                overlay.className = 'absolute inset-0 bg-gradient-to-t from-black/70 to-transparent flex flex-col justify-end p-10';
                const h3 = document.createElement('h3');
                h3.className = 'text-3xl font-bold text-white mb-2';
                h3.textContent = destacado.name || '';
                overlay.appendChild(h3);
                const p = document.createElement('p');
                p.className = 'text-white text-lg mb-4';
                p.textContent = destacado.description || '';
                overlay.appendChild(p);
                innerDiv.appendChild(overlay);
                slideDiv.appendChild(innerDiv);
                carousel.appendChild(slideDiv);
            });
            destacados.forEach((_, i) => {
                const btn = document.createElement('button');
                btn.id = 'slide' + i;
                btn.className = 'w-3 h-3 rounded-full ' + (i === 0 ? 'bg-white' : 'bg-white/50');
                indicatorsContainer.appendChild(btn);
            });

            let currentSlide = 0;
            const totalSlides = destacados.length;
            const slideButtons = Array.from(indicatorsContainer.querySelectorAll('button'));
            const prevButton = document.getElementById('prevSlide');
            const nextButton = document.getElementById('nextSlide');

            function updateSlides(index) {
                if (index < 0) index = totalSlides - 1;
                if (index >= totalSlides) index = 0;
                carousel.style.transform = `translateX(-${index * 100}%)`;
                slideButtons.forEach((button, i) => {
                    button.className = `w-3 h-3 rounded-full ${i === index ? 'bg-white' : 'bg-white/50'}`;
                });
                currentSlide = index;
            }

            slideButtons.forEach((button, index) => {
                button.addEventListener('click', () => updateSlides(index));
            });

            prevButton?.addEventListener('click', () => updateSlides(currentSlide - 1));
            nextButton?.addEventListener('click', () => updateSlides(currentSlide + 1));

            let autoAdvance = setInterval(() => updateSlides(currentSlide + 1), 7000);

            updateSlides(0);

            document.querySelectorAll('#carousel .destacado-slide').forEach(slide => {
                slide.addEventListener('click', function () {
                    const img = slide.querySelector('img');
                    const title = slide.querySelector('h3');
                    const desc = slide.querySelector('p');
                    openImageModal({
                        src: img.src,
                        alt: img.alt,
                        title: title?.textContent || '',
                        desc: desc?.textContent || ''
                    }, null, 0);
                    clearInterval(autoAdvance);
                });
            });

            document.getElementById('closeImageFullModal')?.addEventListener('click', () => {
                closeImageModal();
                autoAdvance = setInterval(() => updateSlides(currentSlide + 1), 5000);
            });
            document.getElementById('imageFullModal')?.addEventListener('click', function (e) {
                if (e.target === this) {
                    closeImageModal();
                    autoAdvance = setInterval(() => updateSlides(currentSlide + 1), 5000);
                }
            });
        }

        const activitiesGrid = document.getElementById('activities-grid');
        const activityFilters = document.getElementById('activity-filters');
        if (activitiesGrid) {

            const allActivities = [
                ...(data.activityData || []).map(a => ({
                    ...a,
                    season: a.season || 'Todo el año',
                    name: a.name,
                    image: a.image || '',
                    description: a.description
                })),
                ...(data.festData || []).map(f => ({
                    ...f,
                    season: f.date || 'fechas variables',
                    name: f.name,
                    image: f.image || '',
                    description: f.description
                }))
            ];

            const uniqueCategories = ['all', ...new Set(allActivities.map(a => a.type))];
            if (activityFilters) {
                activityFilters.textContent = '';
                uniqueCategories.forEach((cat, i) => {
                    const btn = document.createElement('button');
                    btn.dataset.filter = cat;
                    const isFirst = i === 0;
                    btn.className = (isFirst ? 'bg-gray-800 text-white' : 'bg-white text-gray-700 hover:bg-gray-100') + ' px-6 py-3 rounded-xl font-medium shadow-sm whitespace-nowrap transition-colors';
                    btn.textContent = cat === 'all' ? 'Todos' : (categoryConfig[cat]?.label || cat.charAt(0).toUpperCase() + cat.slice(1));
                    activityFilters.appendChild(btn);
                });
            }

            const typeOrder = ['senderismo', 'gastronomia', 'cultura', 'festividades'];
            allActivities.sort((a, b) => typeOrder.indexOf(a.type) - typeOrder.indexOf(b.type));

            activitiesGrid.textContent = '';
            activitiesStore.clear();
            allActivities.forEach((item, idx) => {
                const cat = categoryConfig[item.type] || { bg: 'bg-gray-100', text: 'text-gray-800', label: item.type };
                const key = "act-" + idx;
                activitiesStore.set(key, item);
                const card = document.createElement('div');
                card.className = 'activity-card bg-white rounded-lg shadow-md overflow-hidden';
                card.dataset.category = item.type;
                card.innerHTML = `
                    <div class="h-36 overflow-hidden">
                        <img src="${item.image}" alt="${sanitizeHTML(item.name)}" class="w-full h-full object-cover object-top" loading="lazy">
                    </div>
                    <div class="p-4">
                        <div class="flex justify-between items-center mb-2">
                            <span class="${cat.bg} ${cat.text} text-xs font-medium px-2.5 py-0.5 rounded">${cat.label}</span>
                            <span class="text-gray-500 text-sm">${sanitizeHTML(item.season)}</span>
                        </div>
                        <h3 class="text-lg font-bold mb-2">${sanitizeHTML(item.name)}</h3>
                        <p class="text-gray-700 text-sm line-clamp-3 mb-3">${sanitizeHTML(item.description)}</p>
                        <div class="text-center">
                            <button class="text-primary hover:text-blue-700 font-medium text-sm flex items-center justify-center mx-auto whitespace-nowrap open-activity-modal" data-key="${key}">
                                Leer más
                                <span class="w-4 h-4 flex items-center justify-center ml-1"><i class="ri-arrow-right-line"></i></span>
                            </button>
                        </div>
                    </div>
                `;
                activitiesGrid.appendChild(card);
            });

            filterActivities('all');
            updateFilterButtons('all');
        }
    })
    .catch(err => {
        console.error('Error cargando datos.json:', err);
    });

document.addEventListener('DOMContentLoaded', function () {
    const exploreButton = document.getElementById('exploreButton');
    const welcomeModal = document.getElementById('welcomeModal');
    const closeModalBtn = document.getElementById('closeModal');
    const goToDestacados = document.getElementById('goToDestacados');
    const goToMapa = document.getElementById('goToMapa');

    function smoothScrollTo(elementId) {
        const element = document.getElementById(elementId);
        if (element) element.scrollIntoView({ behavior: 'smooth' });
    }
    exploreButton?.addEventListener('click', () => {
        welcomeModal.classList.remove('hidden');
        document.body.style.overflow = 'hidden';
    });
    closeModalBtn?.addEventListener('click', () => {
        welcomeModal.classList.add('hidden');
        document.body.style.overflow = 'auto';
    });
    goToDestacados?.addEventListener('click', () => {
        welcomeModal.classList.add('hidden');
        document.body.style.overflow = 'auto';
        smoothScrollTo('destacados');
    });
    goToMapa?.addEventListener('click', () => {
        welcomeModal.classList.add('hidden');
        document.body.style.overflow = 'auto';
        smoothScrollTo('mapa');
    });
    welcomeModal?.addEventListener('click', (e) => {
        if (e.target === welcomeModal) {
            welcomeModal.classList.add('hidden');
            document.body.style.overflow = 'auto';
        }
    });
});

document.addEventListener('DOMContentLoaded', function () {
    const menuButton = document.getElementById('menuButton');
    const mobileMenu = document.getElementById('mobileMenu');
    let isMenuOpen = false;
    if (!menuButton || !mobileMenu) return;
    menuButton.addEventListener('click', function (e) {
        e.preventDefault();
        isMenuOpen = !isMenuOpen;
        mobileMenu.classList.toggle('hidden', !isMenuOpen);
        menuButton.querySelector('i').className = isMenuOpen ? 'ri-close-line text-white ri-2x' : 'ri-menu-line text-white ri-2x';
    });
    Array.from(mobileMenu.getElementsByTagName('a')).forEach(link => {
        link.addEventListener('click', () => {
            isMenuOpen = false;
            mobileMenu.classList.add('hidden');
            menuButton.querySelector('i').className = 'ri-menu-line text-white ri-2x';
        });
    });
});

async function openFestividadesGalleryModal() {
    const festividades = galleryData.festividades;
    const galleryModalImages = document.getElementById('galleryModalImages');
    galleryModalImages.innerHTML = '';

    festividades.groups.forEach((group, idx) => {
        const btn = document.createElement('button');
        btn.textContent = group.title;
        btn.className = 'bg-white text-black px-6 py-3 rounded-button font-semibold shadow-sm m-2 border border-gray-300 hover:bg-gray-100 transition-colors text-lg';
        btn.style.letterSpacing = '0.5px';
        btn.addEventListener('click', () => openFiestaImagesModal(idx));
        galleryModalImages.appendChild(btn);
    });

    document.getElementById('galleryModalTitle').textContent = festividades.title;
    document.getElementById('galleryModal').classList.remove('hidden');
}

function openFiestaImagesModal(groupIdx) {
    const festividades = galleryData.festividades;
    const group = festividades.groups[groupIdx];

    let fiestaModal = document.getElementById('fiestaModal');
    if (!fiestaModal) {
        fiestaModal = document.createElement('div');
        fiestaModal.id = 'fiestaModal';
        fiestaModal.className = 'fixed inset-0 bg-black/70 flex items-center justify-center z-[1000]';
        const inner = document.createElement('div');
        inner.className = 'bg-white rounded-lg shadow-2xl w-[90vw] max-w-3xl flex flex-col relative overflow-hidden p-8';
        const closeBtn = document.createElement('button');
        closeBtn.id = 'closeFiestaModal';
        closeBtn.className = 'absolute top-4 right-4 text-gray-600 hover:text-primary text-2xl font-bold';
        closeBtn.textContent = '\u00D7';
        inner.appendChild(closeBtn);
        const titleEl = document.createElement('h3');
        titleEl.id = 'fiestaModalTitle';
        titleEl.className = 'text-2xl font-bold mb-6';
        inner.appendChild(titleEl);
        const imagesDiv = document.createElement('div');
        imagesDiv.id = 'fiestaModalImages';
        imagesDiv.className = 'flex flex-wrap gap-4';
        inner.appendChild(imagesDiv);
        fiestaModal.appendChild(inner);
        document.body.appendChild(fiestaModal);
        document.getElementById('closeFiestaModal').addEventListener('click', () => {
            fiestaModal.classList.add('hidden');
        });
        fiestaModal.addEventListener('click', function (e) {
            if (e.target === this) this.classList.add('hidden');
        });
    }

    document.getElementById('fiestaModalTitle').textContent = group.title;
    const imagesDiv = document.getElementById('fiestaModalImages');
    imagesDiv.textContent = '';
    group.images.forEach((src, idx) => {
        const img = createImgElement(src, group.title, 'gallery-modal-img', group.images, idx);
        imagesDiv.appendChild(img);
    });

    fiestaModal.classList.remove('hidden');
}

document.querySelectorAll('.open-info-modal').forEach(btn => {
    btn.addEventListener('click', function () {
        const infoKey = this.getAttribute('data-info');
        const modal = document.getElementById('infoModal');
        const title = document.getElementById('infoModalTitle');
        const image = document.getElementById('infoModalImage');
        const text = document.getElementById('infoModalText');
        const data = infoData[infoKey];

        text.textContent = '';
        if (data) {
            title.textContent = data.title;
            image.src = data.image;
            image.alt = data.title;
            text.appendChild(plainToHTML(data.description));
        } else {
            title.textContent = "Información";
            image.src = "";
            const p = document.createElement('p');
            p.className = 'text-gray-500';
            p.textContent = 'No hay información disponible.';
            text.appendChild(p);
        }

        modal.classList.remove('hidden');
    });
});

document.getElementById('infoModalImage')?.addEventListener('click', function() {
    openImageModal({
        src: this.src,
        alt: this.alt,
        title: document.getElementById('infoModalTitle').textContent,
        desc: ''
    }, null, 0);
});

document.getElementById('activityModalImage')?.addEventListener('click', function() {
    openImageModal({
        src: this.src,
        alt: this.alt,
        title: document.getElementById('activityModalTitle').textContent,
        desc: document.getElementById('activityModalText').textContent
    }, null, 0);
});

document.addEventListener('click', function(e) {
    const btn = e.target.closest('.open-activity-modal');
    if (!btn) return;
    const key = btn.getAttribute('data-key');
    const item = activitiesStore.get(key);
    if (!item) return;
    const modal = document.getElementById('activityModal');
    const cat = categoryConfig[item.type] || { bg: 'bg-gray-100', text: 'text-gray-800', label: item.type };
    document.getElementById('activityModalTitle').textContent = item.name;
    document.getElementById('activityModalTag').className = 'inline-block text-xs font-medium px-2.5 py-0.5 rounded mb-2 ' + cat.bg + ' ' + cat.text;
    document.getElementById('activityModalTag').textContent = cat.label;
    const dateEl = document.getElementById('activityModalDate');
    const diffEl = document.getElementById('activityModalDifficulty');
    const diffWrapper = document.getElementById('activityModalDiffWrapper');
    const metaRow = document.getElementById('activityModalMetaRow');
    dateEl.textContent = item.season || '';
    diffEl.textContent = item.difficulty || '';
    if (item.difficulty) {
        diffWrapper.classList.remove('hidden');
    } else {
        diffWrapper.classList.add('hidden');
    }
    if (item.season || item.difficulty) {
        metaRow.classList.remove('hidden');
    } else {
        metaRow.classList.add('hidden');
    }
    const img = document.getElementById('activityModalImage');
    if (item.image) {
        img.src = item.image;
        img.alt = item.name;
        img.style.display = '';
    } else {
        img.style.display = 'none';
    }
    const text = document.getElementById('activityModalText');
    text.textContent = '';
    text.appendChild(plainToHTML(item.description));
    modal.classList.remove('hidden');
});

document.addEventListener('click', function(e) {
    const galleryBtn = e.target.closest('.open-gallery-modal');
    if (galleryBtn) {
        const galleryKey = galleryBtn.getAttribute('data-gallery');
        if (galleryKey === 'festividades') {
            openFestividadesGalleryModal();
        } else {
            const modal = document.getElementById('galleryModal');
            const title = document.getElementById('galleryModalTitle');
            const imagesContainer = document.getElementById('galleryModalImages');
            const data = galleryData[galleryKey];

            imagesContainer.textContent = '';
            if (data && data.images) {
                title.textContent = data.title;
                data.images.forEach((src, idx) => {
                    const img = createImgElement(src, data.title, 'gallery-modal-img', data.images, idx);
                    imagesContainer.appendChild(img);
                });
            } else {
                title.textContent = "Galería";
                const p = document.createElement('p');
                p.className = 'text-gray-500';
                p.textContent = 'No hay imágenes disponibles.';
                imagesContainer.appendChild(p);
            }

            modal.classList.remove('hidden');
        }
        return;
    }

    const poiItem = e.target.closest('#interestColumn li[data-coords]');
    if (poiItem) {
        const coords = poiItem.getAttribute('data-coords');
        const [lat, lng] = coords.split(',');
        const mapIframe = document.getElementById('mapIframe');
        if (mapIframe && lat && lng) {
            mapIframe.src = `https://www.google.com/maps?q=${lat},${lng}&hl=es&z=17&output=embed`;
        }

        document.getElementById('popupTitle').textContent = poiItem.querySelector('span').textContent;
        document.getElementById('popupDescription').textContent = poiItem.getAttribute('data-description');
        document.getElementById('popupImage').src = poiItem.getAttribute('data-image');
        document.getElementById('popupImage').alt = poiItem.querySelector('span').textContent;
        document.getElementById('mapPopup').classList.remove('hidden');
    }
});

document.querySelectorAll('.open-legal-modal').forEach(link => {
    link.addEventListener('click', function (e) {
        e.preventDefault();
        const key = this.getAttribute('data-legal');
        const modal = document.getElementById('legalModal');
        const title = document.getElementById('legalModalTitle');
        const text = document.getElementById('legalModalText');
        const data = legalTexts[key];

        text.textContent = '';
        if (data) {
            title.textContent = data.title || "Información Legal";
            text.appendChild(plainToHTML(data.description));
        } else {
            title.textContent = "Información Legal";
            const p = document.createElement('p');
            p.className = 'text-gray-500';
            p.textContent = 'No hay información disponible.';
            text.appendChild(p);
        }

        modal.classList.remove('hidden');
    });
});

let galleryImages = [];
let galleryIndex = 0;

function openImageModal({ src, alt = '', title = '', desc = '' }, images = null, index = 0) {
    const modal = document.getElementById('imageFullModal');
    const img = document.getElementById('imageFullModalImg');
    const prevBtn = document.getElementById('prevImageBtn');
    const nextBtn = document.getElementById('nextImageBtn');

    modal.classList.add('z-[1100]');
    img.src = src;
    img.alt = alt;

    if (images && images.length > 1) {
        galleryImages = images;
        galleryIndex = index;
        prevBtn.classList.remove('hidden');
        nextBtn.classList.remove('hidden');
    } else {
        galleryImages = [];
        galleryIndex = 0;
        prevBtn.classList.add('hidden');
        nextBtn.classList.add('hidden');
    }

    modal.classList.remove('hidden');
}

function navigateGallery(direction) {
    if (galleryImages.length === 0) return;
    galleryIndex += direction;
    if (galleryIndex < 0) galleryIndex = galleryImages.length - 1;
    if (galleryIndex >= galleryImages.length) galleryIndex = 0;
    const img = document.getElementById('imageFullModalImg');
    img.src = galleryImages[galleryIndex];
}

function closeImageModal() {
    document.getElementById('imageFullModal').classList.add('hidden');
}

document.getElementById('closeGalleryModal')?.addEventListener('click', () => closeModal('galleryModal'));
document.getElementById('closeInfoModal')?.addEventListener('click', () => closeModal('infoModal'));
document.getElementById('closeActivityModal')?.addEventListener('click', () => closeModal('activityModal'));
document.getElementById('activityModal')?.addEventListener('click', function (e) { if (e.target === this) closeModal('activityModal'); });
document.getElementById('closeLegalModal')?.addEventListener('click', () => closeModal('legalModal'));
document.getElementById('closeImageFullModal')?.addEventListener('click', closeImageModal);
document.getElementById('imageFullModal')?.addEventListener('click', function (e) {
    if (e.target === this) closeImageModal();
});
document.getElementById('prevImageBtn')?.addEventListener('click', function(e) {
    e.stopPropagation();
    navigateGallery(-1);
});
document.getElementById('nextImageBtn')?.addEventListener('click', function(e) {
    e.stopPropagation();
    navigateGallery(1);
});

function closeModal(modalId) {
    document.getElementById(modalId)?.classList.add('hidden');
}

document.addEventListener('DOMContentLoaded', function () {
    const toggleBtn = document.getElementById('toggle360');
    const mapIframe = document.getElementById('mapIframe');
    const interestColumn = document.getElementById('interestColumn');
    const mapContainer = document.getElementById('mapContainer');
    let is360 = false;

    toggleBtn.addEventListener('click', function () {
        if (!is360) {
            mapIframe.src = "https://www.google.com/maps/embed?pb=!4v1749812740793!6m8!1m7!1sCAoSFkNJSE0wb2dLRUlDQWdJRDAyLXIyRlE.!2m2!1d41.61888117397476!2d-1.965886231627183!3f304.0992493883874!4f-24.811994254561228!5f0.4000000000000002";
            interestColumn.style.display = "none";
            mapContainer.classList.remove('md:w-4/5');
            mapContainer.classList.add('w-full');
            toggleBtn.textContent = "Mapa interactivo";
            is360 = true;
        } else {
            mapIframe.src = "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3000.0!2d-2.0000!3d41.5800!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0xd441f0000000000%3A0x0!2sCiria%2C%20Soria!5e0!3m2!1ses!2ses!4v1678901234567!5m2!1ses!2ses";
            interestColumn.style.display = "";
            mapContainer.classList.remove('w-full');
            mapContainer.classList.add('md:w-4/5');
            toggleBtn.textContent = "Explora Ciria en 360°";
            is360 = false;
        }
    });
});

document.getElementById('closeMapPopup').addEventListener('click', function () {
    document.getElementById('mapPopup').classList.add('hidden');
});

document.getElementById('mapPopup').addEventListener('click', function (e) {
    if (e.target === this) {
        this.classList.add('hidden');
    }
});

document.getElementById('popupImage')?.addEventListener('click', function () {
    openImageModal({
        src: this.src,
        alt: this.alt,
        title: document.getElementById('popupTitle').textContent,
        desc: document.getElementById('popupDescription').textContent
    }, null, 0);
});

const activityFilters = document.getElementById('activity-filters');
const activitiesGrid = document.getElementById('activities-grid');
function filterActivities(category) {
    const activities = activitiesGrid.querySelectorAll('.activity-card');
    activities.forEach(activity => {
        const activityCategory = activity.dataset.category || '';
        if (category === 'all' || activityCategory === category) {
            activity.style.display = 'block';
        } else {
            activity.style.display = 'none';
        }
    });
}
function updateFilterButtons(selectedFilter) {
    const buttons = activityFilters.querySelectorAll('button');
    buttons.forEach(button => {
        if (button.getAttribute('data-filter') === selectedFilter) {
            button.className = 'bg-gray-800 text-white px-6 py-3 rounded-xl font-medium shadow-sm whitespace-nowrap';
        } else {
            button.className = 'bg-white text-gray-700 px-6 py-3 rounded-xl font-medium shadow-sm hover:bg-gray-100 transition-colors whitespace-nowrap';
        }
    });
}
activityFilters.addEventListener('click', (e) => {
    if (e.target.tagName === 'BUTTON') {
        const selectedFilter = e.target.getAttribute('data-filter');
        filterActivities(selectedFilter);
        updateFilterButtons(selectedFilter);
    }
});

function addImageClickEvents(container, title = '', desc = '') {
    Array.from(container.querySelectorAll('img')).forEach(img => {
        img.classList.add('cursor-pointer');
        img.addEventListener('click', function () {
            openImageModal({
                src: img.src,
                alt: img.alt,
                title: title || img.alt || '',
                desc: desc || ''
            });
        });
    });
}

const chatButton = document.getElementById('chatButton');
const chatModal = document.getElementById('chatModal');
const closeChatBtn = document.getElementById('closeChatBtn');
const chatForm = document.getElementById('chatForm');
const chatInput = document.getElementById('chatInput');
const chatMessages = document.getElementById('chatMessages');
const chatTyping = document.getElementById('chatTyping');
const chatSendBtn = document.getElementById('chatSendBtn');

chatButton?.addEventListener('click', () => {
    chatModal.classList.toggle('hidden');
});

closeChatBtn?.addEventListener('click', () => {
    chatModal.classList.add('hidden');
});

chatForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const pregunta = chatInput.value.trim();
    if (!pregunta) return;

    addMessage(pregunta, 'user');
    chatInput.value = '';
    chatSendBtn.disabled = true;

    chatTyping.classList.remove('hidden');
    chatMessages.scrollTop = chatMessages.scrollHeight;

    try {
        const resp = await fetch('/api/chat-n8n', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ pregunta })
        });
        if (!resp.ok) {
            const fallbackResp = await fetch('/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ pregunta })
            });
            const fallbackData = await fallbackResp.json();
            addMessage(fallbackData.respuesta || 'Lo siento, no pude procesar tu pregunta.', 'bot');
        } else {
            const data = await resp.json();
            addMessage(data.respuesta || data.output || 'Lo siento, no pude procesar tu pregunta.', 'bot');
        }
    } catch (err) {
        addMessage('Error de conexión con el asistente. Inténtalo de nuevo.', 'bot');
    } finally {
        chatTyping.classList.add('hidden');
        chatSendBtn.disabled = false;
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }
});

function addMessage(text, type) {
    const div = document.createElement('div');
    div.className = 'flex gap-2 items-start ' + (type === 'user' ? 'justify-end' : '');
    if (type === 'user') {
        div.innerHTML = '<div class="bg-blue-50 border border-blue-200 text-gray-800 rounded-2xl rounded-tr-none px-4 py-2.5 shadow-sm max-w-[80%]"><p class="text-sm">' + escapeHtml(text) + '</p></div>' +
            '<div class="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center flex-shrink-0"><i class="ri-user-line text-primary text-sm"></i></div>';
    } else {
        div.innerHTML = '<div class="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center flex-shrink-0"><i class="ri-robot-line text-primary text-sm"></i></div>' +
            '<div class="bg-white rounded-2xl rounded-tl-none px-4 py-2.5 shadow-sm max-w-[80%]"><p class="text-gray-700 text-sm whitespace-pre-wrap">' + escapeHtml(text) + '</p></div>';
    }
    chatMessages.appendChild(div);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

function escapeHtml(str) {
    const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#x27;' };
    return str.replace(/[&<>"']/g, m => map[m]);
}

(function () {
    var w = document.getElementById('weather-widget');
    if (!w) return;
    var API = 'https://api.open-meteo.com/v1/forecast?latitude=41.6185845&longitude=-1.9679567&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,weather_code&timezone=Europe/Madrid&forecast_days=0';
    var WMO = {
        0: 'Despejado', 1: 'Mayormente despejado', 2: 'Parcialmente nublado', 3: 'Nublado',
        45: 'Niebla', 48: 'Niebla', 51: 'Llovizna', 53: 'Llovizna', 55: 'Llovizna',
        61: 'Lluvia', 63: 'Lluvia', 65: 'Lluvia fuerte',
        71: 'Nieve', 73: 'Nieve', 75: 'Nieve fuerte',
        80: 'Chubascos', 81: 'Chubascos', 82: 'Chubascos fuertes',
        95: 'Tormenta', 96: 'Tormenta', 99: 'Tormenta'
    };
    var ICONS = {
        0: 'ri-sun-line', 1: 'ri-sun-line', 2: 'ri-sun-cloudy-line', 3: 'ri-cloudy-line',
        45: 'ri-foggy-line', 48: 'ri-foggy-line',
        51: 'ri-drizzle-line', 53: 'ri-drizzle-line', 55: 'ri-drizzle-line',
        61: 'ri-rainy-line', 63: 'ri-rainy-line', 65: 'ri-heavy-showers-line',
        71: 'ri-snowy-line', 73: 'ri-snowy-line', 75: 'ri-snowy-line',
        80: 'ri-showers-line', 81: 'ri-showers-line', 82: 'ri-heavy-showers-line',
        95: 'ri-thunderstorms-line', 96: 'ri-thunderstorms-line', 99: 'ri-thunderstorms-line'
    };
    function fill(icon, temp, desc, feels, wind) {
        document.getElementById('weather-icon').innerHTML = '<i class="' + icon + '"></i>';
        document.getElementById('weather-temp').textContent = temp;
        document.getElementById('weather-desc').textContent = desc;
        document.getElementById('weather-feels').textContent = 'Sensación ' + feels + '°C';
        document.getElementById('weather-wind-val').textContent = wind + ' km/h';
    }
    fetch(API)
        .then(function (r) { return r.json(); })
        .then(function (data) {
            var cur = data.current;
            var code = cur.weather_code;
            fill(ICONS[code] || 'ri-sun-line', Math.round(cur.temperature_2m), WMO[code] || '--', Math.round(cur.apparent_temperature), Math.round(cur.wind_speed_10m));
        })
        .catch(function () {
            fill('ri-cloud-off-line', '--', 'Sin datos', '--', '--');
        });
})();
