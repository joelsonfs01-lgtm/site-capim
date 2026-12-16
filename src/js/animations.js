// ===================================
// Animações, Parallax e Modais da UI
// ===================================

import { CONFIG } from './config.js';

export function initAnimations() {
    // Parallax no Hero Split Screen
    const heroSplit = document.querySelector('.hero-split');
    const leftPanel = document.querySelector('.hero-panel-left');
    const rightPanel = document.querySelector('.hero-panel-right');

    if (heroSplit && window.innerWidth > 1024) {
        heroSplit.addEventListener('mousemove', e => {
            const mx = (e.clientX / window.innerWidth - 0.5) * 20;
            const my = (e.clientY / window.innerHeight - 0.5) * 20;
            if (leftPanel) leftPanel.style.transform = `translate(${-mx}px, ${-my}px)`;
            if (rightPanel) rightPanel.style.transform = `translate(${mx}px, ${my}px)`;
        });
    }

    // Fade-in de elementos no Scroll
    const opts = { threshold: 0.1, rootMargin: '0px 0px -50px 0px' };
    const fadeObs = new IntersectionObserver((entries) => {
        entries.forEach(e => {
            if (e.isIntersecting) {
                e.target.classList.add('visible');
                fadeObs.unobserve(e.target);
            }
        });
    }, opts);

    document.querySelectorAll('.service-card, .promo-card').forEach(c => fadeObs.observe(c));

    // Menu Dropup e Modal Sobre
    initDropupAndAboutModal();
}

function initDropupAndAboutModal() {
    const menuDropup = document.getElementById('menuDropup');
    const menuToggleBtn = document.getElementById('menuToggleBtn');
    const menuDropupLinks = document.querySelectorAll('.menu-dropup-link');
    const aboutModal = document.getElementById('aboutModal');
    const dropupAboutBtn = document.getElementById('dropupAboutBtn');
    const aboutModalClose = document.getElementById('aboutModalClose');

    function toggleDropup(e) {
        if (e) e.stopPropagation();
        if (menuDropup) menuDropup.classList.toggle('active');
    }

    function closeDropup() {
        if (menuDropup) menuDropup.classList.remove('active');
    }

    if (menuToggleBtn) menuToggleBtn.addEventListener('click', toggleDropup);

    menuDropupLinks.forEach(link => link.addEventListener('click', closeDropup));

    document.addEventListener('click', (e) => {
        if (menuDropup && !menuDropup.contains(e.target) && e.target !== menuToggleBtn) {
            closeDropup();
        }
    });

    if (dropupAboutBtn && aboutModal) {
        dropupAboutBtn.addEventListener('click', (e) => {
            e.preventDefault();
            closeDropup();
            aboutModal.style.display = 'flex';
            document.body.style.overflow = 'hidden';
        });
    }

    if (aboutModalClose && aboutModal) {
        aboutModalClose.addEventListener('click', () => {
            aboutModal.style.display = 'none';
            document.body.style.overflow = 'auto';
        });
    }

    if (aboutModal) {
        aboutModal.addEventListener('click', (e) => {
            if (e.target === aboutModal) {
                aboutModal.style.display = 'none';
                document.body.style.overflow = 'auto';
            }
        });
    }
}
