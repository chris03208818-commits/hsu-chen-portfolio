/* ============================================================
   主程式邏輯 js/app.js
   - 作品分類篩選、圖像版面/清單索引切換、懸停縮圖預覽
   - 作品詳情抽屜、多圖輪播幻燈片（按鈕/圓點/鍵盤/觸控滑動）
   - 手風琴選單、12 欄格線參考層、即時台北時鐘、一鍵複製信箱、表單驗證
   ============================================================ */

(function () {
  'use strict';

  const config = window.PORTFOLIO_CONFIG || {};
  const projects = window.PORTFOLIO_PROJECTS || [];
  const profile = window.PORTFOLIO_PROFILE || {};

  const state = {
    activeCategory: 'all',
    activeView: 'grid',
    activeProjectId: null,
    activeSlideIndex: 0,
    lastFocusedElement: null,
    toastTimer: null,
  };

  /* 工具函式：安全跳脫 HTML */
  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function pad2(num) {
    return String(num).padStart(2, '0');
  }

  function showToast(message) {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('is-visible');
    toast.setAttribute('aria-hidden', 'false');
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => {
      toast.classList.remove('is-visible');
      toast.setAttribute('aria-hidden', 'true');
    }, 2600);
  }

  function lockBody(locked) {
    document.body.classList.toggle('is-locked', locked);
  }

  /* ------------------------------------------------------------
     1. 台北即時時鐘
     ------------------------------------------------------------ */
  function initClock() {
    const clockEl = document.getElementById('live-clock');
    const mobileClockEl = document.getElementById('mobile-clock');
    const tz = (config.creator && config.creator.timezone) || 'Asia/Taipei';

    function tick() {
      try {
        const now = new Date();
        const formatted = new Intl.DateTimeFormat('en-GB', {
          timeZone: tz,
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false,
        }).format(now);
        if (clockEl) clockEl.textContent = formatted;
        if (mobileClockEl) mobileClockEl.textContent = 'TPE ' + formatted.slice(0, 5);
      } catch (e) {
        if (clockEl) clockEl.textContent = '--:--:--';
      }
    }

    tick();
    setInterval(tick, 1000);
  }

  /* ------------------------------------------------------------
     2. 固定導覽列滾動陰影、Active 狀態、手機選單
     ------------------------------------------------------------ */
  function initHeaderAndGrid() {
    const header = document.getElementById('site-header');
    const gridOverlay = document.getElementById('grid-overlay');
    const gridInner = gridOverlay ? gridOverlay.querySelector('.grid-overlay__inner') : null;
    const gridToggle = document.getElementById('grid-toggle');
    const menuToggle = document.getElementById('menu-toggle');
    const mobileDrawer = document.getElementById('mobile-drawer');

    if (gridInner) {
      gridInner.innerHTML = Array.from({ length: 12 })
        .map(() => '<div class="grid-overlay__col"></div>')
        .join('');
    }

    if (gridToggle && gridOverlay) {
      gridToggle.addEventListener('click', () => {
        const next = !gridOverlay.classList.contains('is-visible');
        gridOverlay.classList.toggle('is-visible', next);
        gridToggle.setAttribute('aria-pressed', String(next));
        showToast(next ? 'GRID OVERLAY ON · 12-COL SYSTEM' : 'GRID OVERLAY OFF');
      });
    }

    window.addEventListener('scroll', () => {
      if (header) header.classList.toggle('is-scrolled', window.scrollY > 12);
    }, { passive: true });

    /* 手機版選單抽屜 */
    function setDrawer(open) {
      if (!menuToggle || !mobileDrawer) return;
      menuToggle.setAttribute('aria-expanded', String(open));
      menuToggle.setAttribute('aria-label', open ? '關閉選單' : '開啟選單');
      mobileDrawer.classList.toggle('is-open', open);
      mobileDrawer.setAttribute('aria-hidden', String(!open));
      lockBody(open || Boolean(state.activeProjectId));
    }

    if (menuToggle && mobileDrawer) {
      menuToggle.addEventListener('click', () => {
        const isOpen = mobileDrawer.classList.contains('is-open');
        setDrawer(!isOpen);
      });

      mobileDrawer.querySelectorAll('a').forEach((link) => {
        link.addEventListener('click', () => setDrawer(false));
      });
    }

    /* 監測目前所在區塊以高亮導覽連結 */
    const navLinks = document.querySelectorAll('.nav-link[data-section]');
    const sections = document.querySelectorAll('main > section[id]');
    if ('IntersectionObserver' in window && sections.length) {
      const spy = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = entry.target.id;
            navLinks.forEach((link) => {
              link.classList.toggle('is-active', link.dataset.section === id);
            });
          }
        });
      }, { rootMargin: '-38% 0px -52% 0px' });

      sections.forEach((sec) => spy.observe(sec));
    }

    /* 回到頂部 */
    const backToTop = document.getElementById('back-to-top');
    if (backToTop) {
      backToTop.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }

    /* 暴露關閉抽屜給全域 ESC 使用 */
    window.__closeMobileDrawer = () => setDrawer(false);
  }

  /* ------------------------------------------------------------
     3. 注入全站文字與關於我資料
     ------------------------------------------------------------ */
  function hydrateStaticContent() {
    const creator = config.creator || {};
    const heroStatus = document.getElementById('hero-status');
    const mobileAvail = document.getElementById('mobile-availability');
    const mobileEmail = document.getElementById('mobile-email-link');

    if (heroStatus) heroStatus.textContent = creator.city || 'TAIPEI, TAIWAN';
    if (mobileAvail) mobileAvail.textContent = creator.availabilityShort || '';
    if (mobileEmail) {
      mobileEmail.textContent = creator.email || '';
      mobileEmail.href = 'mailto:' + (creator.email || '');
    }

    /* 關於我 */
    const portraitImg = document.getElementById('about-portrait-img');
    const aboutStatement = document.getElementById('about-statement');
    const aboutBio = document.getElementById('about-bio');
    const aboutFacts = document.getElementById('about-facts');

    if (portraitImg && profile.portrait) portraitImg.src = profile.portrait;
    if (aboutStatement && profile.statement) aboutStatement.textContent = profile.statement;
    if (aboutBio && Array.isArray(profile.bio)) {
      aboutBio.innerHTML = profile.bio.map((p) => '<p>' + escapeHtml(p) + '</p>').join('');
    }
    if (aboutFacts && Array.isArray(profile.facts)) {
      aboutFacts.innerHTML = profile.facts
        .map((f) => '<div class="about-fact"><dt class="mono-label">' + escapeHtml(f.label) + '</dt><dd>' + escapeHtml(f.value) + '</dd></div>')
        .join('');
    }

    /* 聯絡資訊 */
    const contactAvail = document.getElementById('contact-availability');
    const contactEmail = document.getElementById('contact-email-link');
    const contactLocation = document.getElementById('contact-location');
    const contactResponse = document.getElementById('contact-response');
    const contactSocials = document.getElementById('contact-socials');

    if (contactAvail) contactAvail.textContent = creator.availability || '';
    if (contactEmail) {
      contactEmail.textContent = creator.email || '';
      contactEmail.href = 'mailto:' + (creator.email || '');
    }
    if (contactLocation) contactLocation.textContent = creator.locationDetail || '';
    if (contactResponse) contactResponse.textContent = creator.responseTime || '';
    if (contactSocials && Array.isArray(config.socials)) {
      contactSocials.innerHTML = config.socials
        .map((s) => {
          if (s.reserved || !s.url) {
            return (
              '<li><div class="is-reserved">' +
              '<span>' + escapeHtml(s.label) + ' <span class="mono-label social-handle" style="margin-left:0.35rem;">' + escapeHtml(s.handle) + '</span></span>' +
              '<span class="mono-label">—</span></div></li>'
            );
          }
          return (
            '<li><a href="' + escapeHtml(s.url) + '" target="_blank" rel="noopener noreferrer">' +
            '<span>' + escapeHtml(s.label) + ' <span class="mono-label social-handle" style="color:var(--ink-inverse-muted);margin-left:0.35rem;">' + escapeHtml(s.handle) + '</span></span>' +
            '<span aria-hidden="true">↗</span></a></li>'
          );
        })
        .join('');
    }
  }

  /* ------------------------------------------------------------
     4. 作品集篩選列、網格與清單索引渲染
     ------------------------------------------------------------ */
  function getFilteredProjects() {
    if (state.activeCategory === 'all') return projects;
    return projects.filter((p) => p.category === state.activeCategory);
  }

  function renderFilterBar() {
    const bar = document.getElementById('filter-bar');
    if (!bar || !Array.isArray(config.categories)) return;

    bar.innerHTML = config.categories
      .map((cat) => {
        const count = cat.id === 'all'
          ? projects.length
          : projects.filter((p) => p.category === cat.id).length;
        const isActive = state.activeCategory === cat.id;
        return (
          '<button type="button" class="filter-btn' + (isActive ? ' is-active' : '') + '"' +
          ' role="tab" aria-selected="' + String(isActive) + '" data-category="' + escapeHtml(cat.id) + '">' +
          '<span>' + escapeHtml(cat.labelTC) + '</span>' +
          '<span class="filter-btn__en">' + escapeHtml(cat.labelEN) + '</span>' +
          '<span class="filter-btn__count">' + count + '</span>' +
          '</button>'
        );
      })
      .join('');

    bar.querySelectorAll('.filter-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cat = btn.dataset.category;
        if (cat === state.activeCategory) return;
        state.activeCategory = cat;
        renderFilterBar();
        renderWorks();
      });
    });
  }

  function renderWorks() {
    const grid = document.getElementById('works-grid');
    const indexList = document.getElementById('works-index');
    const countLabel = document.getElementById('works-count-label');
    if (!grid || !indexList) return;

    const list = getFilteredProjects();
    if (countLabel) {
      countLabel.textContent = 'SHOWING ' + pad2(list.length) + ' OF ' + pad2(projects.length) + ' PROJECTS';
    }

    const isFiltered = state.activeCategory !== 'all';
    grid.classList.toggle('is-filtered', isFiltered);

    /* 渲染圖像版面網格 */
    grid.innerHTML = list
      .map((p, idx) => {
        const layoutClass = isFiltered ? '' : (p.layoutClass || '');
        const slideCount = Array.isArray(p.slides) ? p.slides.length : 1;
        const badgeText = pad2(slideCount) + (p.hasVideo ? ' · VIDEO' : ' PLATES');
        const mediaExtra = (p.bordered ? ' work-card__media--bordered' : '') + (p.containCard ? ' work-card__media--contain' : '');
        return (
          '<article class="work-card is-entering ' + escapeHtml(layoutClass) + '"' +
          ' style="animation-delay:' + Math.min(idx * 55, 280) + 'ms"' +
          ' data-open-project="' + escapeHtml(p.id) + '" data-cursor="VIEW" tabindex="0" role="button"' +
          ' aria-label="檢視作品：' + escapeHtml(p.titleTC) + ' ' + escapeHtml(p.titleEN) + '">' +
          '<div class="work-card__media img-frame ' + escapeHtml(p.ratio || 'ratio-4-3') + mediaExtra + '">' +
          '<img src="' + escapeHtml(p.cover) + '" alt="' + escapeHtml(p.titleTC + ' ' + p.titleEN) + '" loading="lazy">' +
          '<span class="work-card__badge">' + badgeText + '</span>' +
          '</div>' +
          '<div class="work-card__meta">' +
          '<span class="work-card__num mono-label">' + escapeHtml(p.code) + '</span>' +
          '<div class="work-card__title-group">' +
          '<h3 class="work-card__title">' + escapeHtml(p.titleTC) +
          '<span class="work-card__title-en">' + escapeHtml(p.titleEN) + '</span></h3>' +
          '</div>' +
          '<div class="work-card__right mono-label">' + escapeHtml(p.year) + '</div>' +
          '</div>' +
          '<p class="work-card__summary">' + escapeHtml(p.summary) + '</p>' +
          '</article>'
        );
      })
      .join('');

    /* 渲染索引清單 */
    indexList.innerHTML = list
      .map(
        (p) =>
          '<button type="button" class="index-row" data-open-project="' + escapeHtml(p.id) + '"' +
          ' data-preview-src="' + escapeHtml(p.cover) + '" data-preview-code="WORK ' + escapeHtml(p.code) + '"' +
          ' data-preview-year="' + escapeHtml(p.year) + '">' +
          '<span class="index-row__code mono-label">' + escapeHtml(p.code) + '</span>' +
          '<span class="index-row__title">' + escapeHtml(p.titleTC) + '<span>' + escapeHtml(p.titleEN) + '</span></span>' +
          '<span class="index-row__cat">' + escapeHtml(p.category) + '</span>' +
          '<span class="index-row__client">' + escapeHtml(p.client.split('/')[0].trim()) + '</span>' +
          '<span class="index-row__year mono-label">' + escapeHtml(p.year) + ' <span aria-hidden="true">↗</span></span>' +
          '</button>'
      )
      .join('');

    /* 切換顯示 */
    grid.hidden = state.activeView !== 'grid';
    indexList.hidden = state.activeView !== 'index';

    bindProjectOpeners(grid);
    bindProjectOpeners(indexList);
    bindIndexHoverPreview();
  }

  function initViewSwitcher() {
    const buttons = document.querySelectorAll('.view-btn[data-view]');
    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const view = btn.dataset.view;
        if (view === state.activeView) return;
        state.activeView = view;
        buttons.forEach((b) => {
          const active = b.dataset.view === view;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-pressed', String(active));
        });
        renderWorks();
      });
    });
  }

  function bindProjectOpeners(scope) {
    (scope || document).querySelectorAll('[data-open-project]').forEach((el) => {
      if (el.dataset.boundOpen === 'true') return;
      el.dataset.boundOpen = 'true';
      el.addEventListener('click', () => {
        openProjectModal(el.dataset.openProject, el);
      });
      if (el.tagName !== 'BUTTON' && el.tagName !== 'A') {
        el.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openProjectModal(el.dataset.openProject, el);
          }
        });
      }
    });
  }

  /* 清單索引懸停縮圖預覽（僅桌機滑鼠） */
  function bindIndexHoverPreview() {
    const preview = document.getElementById('index-preview');
    const previewImg = document.getElementById('index-preview-img');
    const previewCode = document.getElementById('index-preview-code');
    const previewYear = document.getElementById('index-preview-year');
    if (!preview || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    document.querySelectorAll('.index-row').forEach((row) => {
      row.addEventListener('mouseenter', () => {
        previewImg.src = row.dataset.previewSrc || '';
        previewImg.alt = '';
        previewCode.textContent = row.dataset.previewCode || '';
        previewYear.textContent = row.dataset.previewYear || '';
        preview.classList.add('is-visible');
      });
      row.addEventListener('mousemove', (e) => {
        const offsetX = 28;
        const offsetY = -75;
        const maxX = window.innerWidth - 270;
        const x = Math.min(e.clientX + offsetX, maxX);
        const y = Math.max(80, Math.min(e.clientY + offsetY, window.innerHeight - 230));
        preview.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0) scale(1)';
      });
      row.addEventListener('mouseleave', () => {
        preview.classList.remove('is-visible');
      });
    });
  }

  /* 圖片懸停自訂游標標籤（僅桌機滑鼠） */
  function initCursorTag() {
    const tag = document.getElementById('cursor-tag');
    if (!tag || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    let visible = false;
    document.addEventListener('mousemove', (e) => {
      const target = e.target.closest('[data-cursor]');
      if (target && !state.activeProjectId) {
        if (!visible) {
          tag.textContent = target.dataset.cursor || 'VIEW';
          tag.classList.add('is-visible');
          visible = true;
        }
        tag.style.transform = 'translate3d(' + e.clientX + 'px,' + e.clientY + 'px,0) translate(-50%, -50%) scale(1)';
      } else if (visible) {
        tag.classList.remove('is-visible');
        visible = false;
      }
    }, { passive: true });
  }

  /* ------------------------------------------------------------
     5. 作品詳情抽屜與多圖輪播幻燈片 (Case Study Modal + Carousel)
     ------------------------------------------------------------ */
  function openProjectModal(projectId, triggerEl) {
    const project = projects.find((p) => p.id === projectId);
    const modal = document.getElementById('project-modal');
    const panel = modal ? modal.querySelector('.project-modal__panel') : null;
    const scrollArea = document.getElementById('modal-scroll-area');
    if (!project || !modal || !panel) return;

    state.activeProjectId = project.id;
    state.activeSlideIndex = 0;
    state.lastFocusedElement = triggerEl || document.activeElement;

    /* 預留單件作品獨立色彩設定 */
    const theme = project.theme || {};
    panel.style.setProperty('--project-accent', theme.accent || '#141413');
    panel.style.setProperty('--project-surface', theme.surface || '#F5F5F3');
    panel.style.setProperty('--project-ink', theme.ink || '#141413');

    /* 填入標題與基本資訊 */
    document.getElementById('modal-code').textContent = 'WORK ' + project.code;
    document.getElementById('modal-category').textContent = project.categoryLabel;
    document.getElementById('modal-title').textContent = project.titleTC;
    document.getElementById('modal-subtitle').textContent = project.titleEN;
    document.getElementById('modal-year').textContent = project.year;

    const specsEl = document.getElementById('modal-specs');
    const specs = [
      ['CLIENT / 委託單位', project.client],
      ['ROLE / 擔任角色', project.role],
      ['MEDIUM / 媒材工藝', project.medium],
      ['SPEC / 尺寸規格', project.dimensions],
    ];
    specsEl.innerHTML = specs
      .map((s) => '<div class="modal-spec"><dt>' + escapeHtml(s[0]) + '</dt><dd>' + escapeHtml(s[1]) + '</dd></div>')
      .join('');

    /* 色彩預留色票 */
    const swatchesEl = document.getElementById('modal-swatches');
    const paletteNote = document.getElementById('modal-palette-note');
    swatchesEl.innerHTML = (theme.swatches || ['#141413', '#52524E', '#B8B8B2', '#F5F5F3'])
      .map((hex) => '<span class="swatch" style="background:' + escapeHtml(hex) + ';" title="' + escapeHtml(hex) + '"></span>')
      .join('');
    paletteNote.textContent = theme.note || '';

    /* 創作論述 */
    document.getElementById('modal-overview').textContent = project.overview || '';
    document.getElementById('modal-approach').textContent = project.approach || '';
    document.getElementById('modal-credits').textContent = project.credits || '';

    /* 上一件 / 下一件 */
    const currentIdx = projects.findIndex((p) => p.id === project.id);
    const prevProj = projects[(currentIdx - 1 + projects.length) % projects.length];
    const nextProj = projects[(currentIdx + 1) % projects.length];
    document.getElementById('modal-prev-title').textContent = prevProj.titleTC + ' ' + prevProj.titleEN;
    document.getElementById('modal-next-title').textContent = nextProj.titleTC + ' ' + nextProj.titleEN;
    document.getElementById('modal-prev-project').dataset.targetId = prevProj.id;
    document.getElementById('modal-next-project').dataset.targetId = nextProj.id;

    renderCarousel(project.slides || []);

    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    lockBody(true);
    if (scrollArea) scrollArea.scrollTop = 0;

    /* 隱藏懸停預覽與游標標籤 */
    const cursorTag = document.getElementById('cursor-tag');
    const preview = document.getElementById('index-preview');
    if (cursorTag) cursorTag.classList.remove('is-visible');
    if (preview) preview.classList.remove('is-visible');

    setTimeout(() => {
      const closeBtn = document.getElementById('modal-close');
      if (closeBtn) closeBtn.focus({ preventScroll: true });
    }, 60);
  }

  function pauseModalVideos() {
    document.querySelectorAll('#carousel-track video').forEach((v) => {
      try { v.pause(); } catch (e) {}
    });
  }

  function closeProjectModal() {
    const modal = document.getElementById('project-modal');
    if (!modal || !state.activeProjectId) return;
    pauseModalVideos();
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    state.activeProjectId = null;
    lockBody(false);

    if (state.lastFocusedElement && typeof state.lastFocusedElement.focus === 'function') {
      state.lastFocusedElement.focus({ preventScroll: true });
    }
  }

  function renderCarousel(slides) {
    const track = document.getElementById('carousel-track');
    const dots = document.getElementById('carousel-dots');
    if (!track || !dots) return;

    track.innerHTML = slides
      .map((slide) => {
        if (slide.type === 'video') {
          return (
            '<div class="carousel__slide carousel__slide--contain">' +
            '<video controls playsinline preload="metadata"' +
            (slide.poster ? ' poster="' + escapeHtml(slide.poster) + '"' : '') + '>' +
            '<source src="' + escapeHtml(slide.src) + '" type="video/mp4">' +
            '您的瀏覽器不支援內嵌影片播放。' +
            '</video></div>'
          );
        }
        const styleParts = [];
        if (slide.crop) {
          styleParts.push('transform-origin:' + slide.crop.origin);
          styleParts.push('transform:scale(' + slide.crop.scale + ')');
          if (slide.crop.contrast) styleParts.push('filter:contrast(' + slide.crop.contrast + ')');
        }
        const cls = 'carousel__slide' + (slide.fit === 'contain' ? ' carousel__slide--contain' : '');
        return (
          '<div class="' + cls + '">' +
          '<img src="' + escapeHtml(slide.src) + '" alt="' + escapeHtml(slide.alt || '') + '"' +
          (styleParts.length ? ' style="' + escapeHtml(styleParts.join(';')) + '"' : '') + '>' +
          '</div>'
        );
      })
      .join('');

    dots.innerHTML = slides
      .map(
        (_, i) =>
          '<button type="button" class="carousel__dot' + (i === 0 ? ' is-active' : '') + '"' +
          ' role="tab" aria-selected="' + String(i === 0) + '" aria-label="切換至第 ' + (i + 1) + ' 張影像"' +
          ' data-slide-index="' + i + '"></button>'
      )
      .join('');

    dots.querySelectorAll('.carousel__dot').forEach((dot) => {
      dot.addEventListener('click', () => {
        goToSlide(Number(dot.dataset.slideIndex));
      });
    });

    updateCarouselUI();
  }

  function goToSlide(index) {
    const project = projects.find((p) => p.id === state.activeProjectId);
    if (!project || !Array.isArray(project.slides) || !project.slides.length) return;
    pauseModalVideos();
    const total = project.slides.length;
    state.activeSlideIndex = (index + total) % total;
    updateCarouselUI();
  }

  function updateCarouselUI() {
    const project = projects.find((p) => p.id === state.activeProjectId);
    if (!project || !Array.isArray(project.slides)) return;
    const slides = project.slides;
    const idx = state.activeSlideIndex;
    const track = document.getElementById('carousel-track');
    const counter = document.getElementById('carousel-counter');
    const caption = document.getElementById('carousel-caption');
    const metaEl = document.getElementById('carousel-meta');
    const prevBtn = document.getElementById('carousel-prev');
    const nextBtn = document.getElementById('carousel-next');

    if (track) track.style.transform = 'translateX(-' + (idx * 100) + '%)';
    if (counter) counter.textContent = pad2(idx + 1) + ' / ' + pad2(slides.length);
    if (caption) caption.textContent = slides[idx] ? slides[idx].caption : '';
    if (metaEl) {
      const m = slides[idx] && slides[idx].meta ? slides[idx].meta : '';
      metaEl.textContent = m;
      metaEl.style.display = m ? 'block' : 'none';
    }

    document.querySelectorAll('#carousel-dots .carousel__dot').forEach((dot, i) => {
      const active = i === idx;
      dot.classList.toggle('is-active', active);
      dot.setAttribute('aria-selected', String(active));
    });

    const single = slides.length <= 1;
    if (prevBtn) prevBtn.disabled = single;
    if (nextBtn) nextBtn.disabled = single;
  }

  function initModalAndCarousel() {
    const modal = document.getElementById('project-modal');
    if (!modal) return;

    modal.querySelectorAll('[data-close-modal]').forEach((el) => {
      el.addEventListener('click', closeProjectModal);
    });
    document.getElementById('modal-close').addEventListener('click', closeProjectModal);

    document.getElementById('carousel-prev').addEventListener('click', () => goToSlide(state.activeSlideIndex - 1));
    document.getElementById('carousel-next').addEventListener('click', () => goToSlide(state.activeSlideIndex + 1));

    document.getElementById('modal-prev-project').addEventListener('click', function () {
      openProjectModal(this.dataset.targetId, state.lastFocusedElement);
    });
    document.getElementById('modal-next-project').addEventListener('click', function () {
      openProjectModal(this.dataset.targetId, state.lastFocusedElement);
    });

    /* 鍵盤支援：Esc 關閉、左右鍵切換幻燈片 */
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (state.activeProjectId) {
          closeProjectModal();
        } else if (typeof window.__closeMobileDrawer === 'function') {
          window.__closeMobileDrawer();
        }
      } else if (state.activeProjectId) {
        if (e.key === 'ArrowRight') goToSlide(state.activeSlideIndex + 1);
        if (e.key === 'ArrowLeft') goToSlide(state.activeSlideIndex - 1);
      }
    });

    /* 手機觸控左右滑動切換幻燈片 */
    const viewport = document.getElementById('carousel-viewport');
    let touchStartX = 0;
    let touchStartY = 0;
    if (viewport) {
      viewport.addEventListener('touchstart', (e) => {
        touchStartX = e.changedTouches[0].clientX;
        touchStartY = e.changedTouches[0].clientY;
      }, { passive: true });
      viewport.addEventListener('touchend', (e) => {
        const dx = e.changedTouches[0].clientX - touchStartX;
        const dy = e.changedTouches[0].clientY - touchStartY;
        if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy)) {
          if (dx < 0) goToSlide(state.activeSlideIndex + 1);
          else goToSlide(state.activeSlideIndex - 1);
        }
      }, { passive: true });
    }
  }

  /* ------------------------------------------------------------
     6. 關於我手風琴選單 (Accordion)
     ------------------------------------------------------------ */
  function initAccordion() {
    const container = document.getElementById('about-accordion');
    if (!container || !Array.isArray(profile.accordion)) return;

    container.innerHTML = profile.accordion
      .map((item, idx) => {
        const isOpen = Boolean(item.open);
        const panelId = 'accordion-panel-' + idx;
        const triggerId = 'accordion-trigger-' + idx;
        const bodyHtml = Array.isArray(item.items)
          ? '<ul class="accordion-list">' +
            item.items
              .map(
                (li) =>
                  '<li><span>' + escapeHtml(li.name) + '</span>' +
                  '<span class="accordion-list__meta">' + escapeHtml(li.meta || '') + '</span></li>'
              )
              .join('') +
            '</ul>'
          : '<p>' + escapeHtml(item.text || '') + '</p>';

        return (
          '<div class="accordion-item">' +
          '<button type="button" id="' + triggerId + '" class="accordion-trigger"' +
          ' aria-expanded="' + String(isOpen) + '" aria-controls="' + panelId + '">' +
          '<span class="accordion-trigger__num">' + escapeHtml(item.num) + '</span>' +
          '<span><span class="accordion-trigger__title">' + escapeHtml(item.titleTC) + '</span>' +
          '<span class="accordion-trigger__en">' + escapeHtml(item.titleEN) + '</span></span>' +
          '<span class="accordion-trigger__icon" aria-hidden="true"></span>' +
          '</button>' +
          '<div id="' + panelId + '" class="accordion-panel" role="region" aria-labelledby="' + triggerId + '" data-open="' + String(isOpen) + '">' +
          '<div class="accordion-panel__inner"><div class="accordion-panel__content">' + bodyHtml + '</div></div>' +
          '</div></div>'
        );
      })
      .join('');

    container.querySelectorAll('.accordion-trigger').forEach((trigger) => {
      trigger.addEventListener('click', () => {
        const panel = document.getElementById(trigger.getAttribute('aria-controls'));
        const nextOpen = trigger.getAttribute('aria-expanded') !== 'true';
        trigger.setAttribute('aria-expanded', String(nextOpen));
        if (panel) panel.dataset.open = String(nextOpen);
      });
    });
  }

  /* ------------------------------------------------------------
     7. 一鍵複製電子郵件與聯絡表單驗證
     ------------------------------------------------------------ */
  function initContact() {
    const copyBtn = document.getElementById('copy-email-btn');
    const email = (config.creator && config.creator.email) || '';

    if (copyBtn && email) {
      copyBtn.addEventListener('click', () => {
        const onSuccess = () => {
          copyBtn.classList.add('is-copied');
          copyBtn.querySelector('span').textContent = 'COPIED';
          showToast('已複製電子郵件 · ' + email);
          setTimeout(() => {
            copyBtn.classList.remove('is-copied');
            copyBtn.querySelector('span').textContent = 'COPY';
          }, 1800);
        };

        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(email).then(onSuccess).catch(() => fallbackCopy(email, onSuccess));
        } else {
          fallbackCopy(email, onSuccess);
        }
      });
    }

    function fallbackCopy(text, cb) {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        cb();
      } catch (e) {
        showToast(text);
      }
      document.body.removeChild(ta);
    }

    const form = document.getElementById('contact-form');
    const feedback = document.getElementById('form-feedback');
    if (!form) return;

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const nameVal = form.elements.name.value.trim();
      const emailVal = form.elements.email.value.trim();
      const msgVal = form.elements.message.value.trim();
      const projectTypeVal = form.elements.projectType.value;
      const websiteVal = form.elements.website ? form.elements.website.value.trim() : '';

      let valid = true;
      setError('name', '');
      setError('email', '');
      setError('message', '');

      if (!nameVal) {
        setError('name', '請填寫您的姓名或單位。');
        valid = false;
      }
      if (!emailVal || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal)) {
        setError('email', '請輸入有效的電子郵件格式。');
        valid = false;
      }
      if (msgVal.length < 8) {
        setError('message', '請簡短描述您的需求或想法（至少 8 個字）。');
        valid = false;
      }

      if (!valid) return;

      const submitBtn = form.querySelector('button[type="submit"]');
      if (submitBtn) submitBtn.disabled = true;
      if (feedback) {
        feedback.hidden = false;
        feedback.textContent = '訊息傳送中，請稍候⋯';
      }

      try {
        const typeLabels = {
          graphic: '平面設計與視覺識別',
          photography: '藝術／紀實攝影',
          editorial: '書籍與刊物編排',
          experimental: '實驗視覺與展覽合作',
          other: '其他合作或交流',
        };
        const recipient = (config.creator && config.creator.email) || 'chris03208818@gmail.com';
        const response = await fetch('https://formsubmit.co/ajax/' + encodeURIComponent(recipient), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
          body: JSON.stringify({
            '姓名／單位': nameVal,
            'Email': emailVal,
            '合作類型': typeLabels[projectTypeVal] || typeLabels.other,
            '訊息': msgVal,
            _subject: '[作品集聯絡] ' + nameVal + '｜' + (typeLabels[projectTypeVal] || typeLabels.other),
            _replyto: emailVal,
            _template: 'table',
            _captcha: 'false',
            _honey: websiteVal,
          }),
        });
        const result = await response.json().catch(() => ({}));
        const succeeded = result.success === true || result.success === 'true';
        if (!response.ok || !succeeded) {
          throw new Error(result.message || '目前無法送出訊息，請改用 Email 直接聯絡。');
        }

        if (feedback) {
          feedback.hidden = false;
          feedback.textContent = '已收到你的訊息，謝謝！我會在工作日 24–48 小時內回覆。';
        }
        showToast('MESSAGE SENT · 已寄出');
        form.reset();
      } catch (error) {
        if (feedback) {
          feedback.hidden = false;
          feedback.textContent = error.message || '目前無法送出訊息，請改用 Email 直接聯絡。';
        }
        showToast('MESSAGE FAILED · 請改用 Email');
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });

    function setError(field, message) {
      const el = form.querySelector('[data-error-for="' + field + '"]');
      if (el) el.textContent = message;
    }
  }

  /* ------------------------------------------------------------
     8. 進場揭示動畫
     ------------------------------------------------------------ */
  function initScrollReveal() {
    const items = document.querySelectorAll('.reveal');
    if (!('IntersectionObserver' in window)) {
      items.forEach((el) => el.classList.add('is-revealed'));
      return;
    }

    const observer = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-revealed');
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });

    items.forEach((el) => observer.observe(el));
  }

  /* ------------------------------------------------------------
     啟動初始化
     ------------------------------------------------------------ */
  document.addEventListener('DOMContentLoaded', () => {
    initClock();
    initHeaderAndGrid();
    hydrateStaticContent();
    renderFilterBar();
    initViewSwitcher();
    renderWorks();
    bindProjectOpeners(document.getElementById('home'));
    initCursorTag();
    initModalAndCarousel();
    initAccordion();
    initContact();
    initScrollReveal();
  });
})();
