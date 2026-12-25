(() => {
    'use strict';

    const $  = (sel, ctx = document) => ctx.querySelector(sel);
    const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];
    const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* ======================================================================
       1. Шапка и мобильное меню
       ====================================================================== */
    const root     = document.documentElement;
    const navbar   = $('#navbar');
    const menuBtn  = $('#menuBtn');
    const navMenu  = $('#navMenu');
    const desktop  = window.matchMedia('(min-width: 768px)');
    // Пока меню открыто, всё остальное на странице «выключено» для клавиатуры и скринридеров
    const pageParts = ['main', '.footer', '#ctaFixed'].map((s) => $(s)).filter(Boolean);

    $$('a', navMenu).forEach((link, i) => link.style.setProperty('--i', i));

    function setMenu(open, { returnFocus = false } = {}) {
        if (open && desktop.matches) return;
        menuBtn.classList.toggle('active', open);
        navMenu.classList.toggle('active', open);
        menuBtn.setAttribute('aria-expanded', String(open));
        menuBtn.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
        root.classList.toggle('menu-open', open);
        pageParts.forEach((el) => { el.inert = open; });
        if (!open && returnFocus) menuBtn.focus();
    }

    menuBtn.addEventListener('click', () => setMenu(!navMenu.classList.contains('active')));
    $$('a', navMenu).forEach((link) => link.addEventListener('click', () => setMenu(false)));
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && navMenu.classList.contains('active')) setMenu(false, { returnFocus: true });
    });
    // При переходе на десктоп меню сбрасывается, чтобы не остался заблокированный скролл
    desktop.addEventListener('change', () => setMenu(false));

    // Шапка меняет вид после прокрутки; кнопка «Обсудить проект» появляется после первого экрана
    const ctaFixed = $('#ctaFixed');
    const scrollDown = $('#scrollDown');
    let ticking = false;
    function onScroll() {
        const y = window.scrollY;
        navbar.classList.toggle('scrolled', y > 8);
        ctaFixed.classList.toggle('show', y > 420);
        if (scrollDown) scrollDown.classList.toggle('is-hidden', y > 60);
        ticking = false;
    }
    window.addEventListener('scroll', () => {
        if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
    }, { passive: true });
    onScroll();

    /* ======================================================================
       2. Подсветка текущего раздела в меню
       ====================================================================== */
    const navLinks = $$('.nav-link');
    const sections = navLinks.map((a) => $(a.getAttribute('href'))).filter(Boolean);
    if ('IntersectionObserver' in window && sections.length) {
        const spy = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                navLinks.forEach((a) => {
                    const current = a.getAttribute('href') === '#' + entry.target.id;
                    a.classList.toggle('is-current', current);
                    if (current) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
                });
            });
        }, { rootMargin: '-45% 0px -50% 0px' });
        sections.forEach((s) => spy.observe(s));
    }

    /* ======================================================================
       3. Анимация появления при скролле
       ====================================================================== */
    const revealEls = $$('.reveal, .draw-line');

    function markDone(el) {
        const finish = (e) => {
            if (e.propertyName !== 'opacity' && e.propertyName !== 'transform') return;
            el.classList.add('done');
            el.removeEventListener('transitionend', finish);
        };
        el.addEventListener('transitionend', finish);
    }

    if (reduceMotion || !('IntersectionObserver' in window)) {
        revealEls.forEach((el) => el.classList.add('active', 'done'));
    } else {
        const revealObserver = new IntersectionObserver((entries, observer) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                entry.target.classList.add('active');
                markDone(entry.target);
                observer.unobserve(entry.target);
            });
        }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });
        revealEls.forEach((el) => revealObserver.observe(el));
    }

    /* ======================================================================
       4. Аккордеон FAQ
          Состояние хранится в классе .is-open — он НЕ пересекается с .active
          из анимации появления (именно эта путаница была причиной бага).
       ====================================================================== */
    const faqItems = $$('.faq-item');

    function setFaq(item, open) {
        item.classList.toggle('is-open', open);
        $('.faq-question', item).setAttribute('aria-expanded', String(open));
    }

    faqItems.forEach((item) => {
        $('.faq-question', item).addEventListener('click', () => {
            const willOpen = !item.classList.contains('is-open');
            faqItems.forEach((other) => { if (other !== item) setFaq(other, false); });
            setFaq(item, willOpen);
        });
    });

    /* ======================================================================
       5. Подсветка карточек за курсором
       ====================================================================== */
    if (window.matchMedia('(hover: hover)').matches) {
        $$('.card').forEach((card) => {
            card.addEventListener('pointermove', (e) => {
                const r = card.getBoundingClientRect();
                card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
                card.style.setProperty('--my', (e.clientY - r.top) + 'px');
            });
        });
    }

    /* ======================================================================
       6. Демо: чат Telegram
       ====================================================================== */
    const tgMockup = $('#tgMockup');
    const tgChat   = $('#tgChat');
    const messages = [
        { text: 'Привет! Хочу заказать сайт.', type: 'user', time: '12:01' },
        { text: 'Здравствуйте! Отличный выбор. Какой сайт вам нужен?', type: 'bot', time: '12:01' },
        { text: 'Landing page для услуг.', type: 'user', time: '12:02' },
        { text: 'Понял. Срок 3-5 дней, стоимость от $300. Оставляем заявку?', type: 'bot', time: '12:02' },
        { text: 'Да, давайте!', type: 'user', time: '12:03' }
    ];

    function addMessage({ text, type, time }) {
        const el = document.createElement('div');
        el.className = `tg-msg ${type}`;
        const body = document.createElement('span');
        body.textContent = text;
        const stamp = document.createElement('span');
        stamp.className = 'tg-time';
        stamp.textContent = time;
        el.append(body, stamp);
        tgChat.appendChild(el);
        tgChat.scrollTop = tgChat.scrollHeight;
        requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('show')));
        return el;
    }

    function addTyping() {
        const el = document.createElement('div');
        el.className = 'tg-msg bot tg-typing';
        el.innerHTML = '<i></i><i></i><i></i>';
        tgChat.appendChild(el);
        tgChat.scrollTop = tgChat.scrollHeight;
        requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('show')));
        return el;
    }

    let chatRun = 0;
    async function playChat() {
        const run = ++chatRun;
        tgChat.textContent = '';

        if (reduceMotion) {
            messages.forEach((m) => addMessage(m));
            $$('.tg-msg', tgChat).forEach((el) => el.classList.add('show'));
            return;
        }

        await sleep(700);
        for (const m of messages) {
            if (run !== chatRun) return;
            if (m.type === 'bot') {
                const typing = addTyping();
                await sleep(1400);
                typing.remove();
            } else {
                await sleep(900);
            }
            if (run !== chatRun) return;
            addMessage(m);
            await sleep(500);
        }
        // Пауза и повтор, пока демо на экране
        await sleep(5000);
        if (run === chatRun) playChat();
    }
    function stopChat() { chatRun++; }

    /* ======================================================================
       7. Демо: загрузка сайта
       ====================================================================== */
    const siteMockup = $('#siteMockup');
    const siteLoader = $('#siteLoader');
    const siteLoaded = $('#siteLoaded');
    let siteTimer = 0;

    function playSite() {
        clearTimeout(siteTimer);
        if (reduceMotion) { showSite(); return; }
        siteTimer = setTimeout(showSite, 1800);
    }
    function showSite() {
        siteLoader.classList.add('hidden');
        siteLoaded.classList.add('visible');
    }
    function resetSite() {
        clearTimeout(siteTimer);
        siteLoader.classList.remove('hidden');
        siteLoaded.classList.remove('visible');
    }

    // Каждое демо запускается, когда оно само появилось на экране, и сбрасывается, когда ушло
    if ('IntersectionObserver' in window) {
        const demoObserver = (target, onEnter, onLeave) => new IntersectionObserver((entries) => {
            entries.forEach((e) => (e.isIntersecting ? onEnter() : onLeave()));
        }, { threshold: 0.4 }).observe(target);

        demoObserver(tgMockup, playChat, stopChat);
        demoObserver(siteMockup, playSite, resetSite);
    } else {
        playChat();
        showSite();
    }
})();
