/**
 * Caservi - Script principal
 * - Cabecera con sombra al hacer scroll
 * - Menú móvil accesible (Escape, trampa de foco)
 * - Enlace activo según la sección visible (home)
 * - Aparición suave de bloques (.reveal)
 * - Validación accesible del formulario
 * - Mapa de Google cargado solo con consentimiento o bajo demanda
 * - Aviso de cookies (aceptar / rechazar / configurar)
 * - Año del pie
 */

(function () {
    'use strict';

    document.documentElement.classList.add('js');

    const $ = (sel, ctx = document) => ctx.querySelector(sel);
    const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

    // ===========================================
    // CABECERA
    // ===========================================
    const Header = {
        init() {
            const header = $('#header');
            if (!header) return;
            const update = () => header.classList.toggle('is-scrolled', window.scrollY > 8);
            update();
            window.addEventListener('scroll', update, { passive: true });
        }
    };

    // ===========================================
    // MENÚ MÓVIL
    // ===========================================
    const MobileMenu = {
        init() {
            this.toggle = $('#menuToggle');
            this.menu = $('#navMenu');
            if (!this.toggle || !this.menu) return;

            this.toggle.addEventListener('click', () => (this.isOpen() ? this.close() : this.open()));

            $$('a', this.menu).forEach(link => link.addEventListener('click', () => this.close(false)));

            document.addEventListener('keydown', (e) => {
                if (!this.isOpen()) return;
                if (e.key === 'Escape') this.close();
                if (e.key === 'Tab') this.trapFocus(e);
            });

            window.matchMedia('(min-width: 1001px)').addEventListener('change', (mq) => {
                if (mq.matches) this.close(false);
            });
        },

        isOpen() {
            return this.toggle.getAttribute('aria-expanded') === 'true';
        },

        open() {
            this.toggle.setAttribute('aria-expanded', 'true');
            this.toggle.setAttribute('aria-label', 'Cerrar menú');
            this.menu.classList.add('is-open');
            document.body.style.overflow = 'hidden';
            const first = $('a', this.menu);
            if (first) first.focus();
        },

        close(returnFocus = true) {
            this.toggle.setAttribute('aria-expanded', 'false');
            this.toggle.setAttribute('aria-label', 'Abrir menú');
            this.menu.classList.remove('is-open');
            document.body.style.overflow = '';
            if (returnFocus) this.toggle.focus();
        },

        trapFocus(e) {
            const focusables = [this.toggle, ...$$('a, button', this.menu)];
            const first = focusables[0];
            const last = focusables[focusables.length - 1];
            if (e.shiftKey && document.activeElement === first) {
                e.preventDefault();
                last.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
                e.preventDefault();
                first.focus();
            }
        }
    };

    // ===========================================
    // ENLACE ACTIVO (solo enlaces a secciones de la página actual)
    // ===========================================
    const ActiveLink = {
        init() {
            const links = $$('.nav-link[href^="#"]');
            if (!links.length || !('IntersectionObserver' in window)) return;

            const map = new Map();
            links.forEach(link => {
                const section = $(link.getAttribute('href'));
                if (section) map.set(section, link);
            });

            const observer = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (!entry.isIntersecting) return;
                    links.forEach(l => l.removeAttribute('aria-current'));
                    const link = map.get(entry.target);
                    if (link) link.setAttribute('aria-current', 'true');
                });
            }, { rootMargin: '-45% 0px -50% 0px' });

            map.forEach((_, section) => observer.observe(section));
        }
    };

    // ===========================================
    // Las mismas indicaciones sirven en la guía y en las seis páginas con formulario.
    const serviceHints = {
        'instalaciones-termicas': 'Indica si la caldera es individual o comunitaria, qué falla y desde cuándo. Si ves un código de error, inclúyelo.',
        climatizacion: 'Cuéntanos cuántas estancias hay, su superficie aproximada y si ya tienes equipos instalados.',
        'electricidad-baja-tension': 'Indica qué zonas se quedan sin luz, con qué frecuencia y si coincide con el uso de algún equipo.',
        'reformas-integrales': 'Describe las zonas que quieres renovar, los trabajos que necesitas y las fechas que tienes en mente.',
        suministros: 'Indica el tipo de material, la cantidad y, si la conoces, la referencia o marca del producto.',
        otro: 'Cuéntanos qué tipo de edificio es, en qué municipio está y qué instalaciones necesitan atención.'
    };

    function initGuide(select, message) {
        const dialog = $('#guide');
        if (!dialog?.showModal) return;
        const open = $('.guide-open');
        const choices = $('.guide-choices', dialog);
        const result = $('.guide-result', dialog);
        const heading = $('#recommendation');
        let selected;
        let previousDraft = '';

        function reset() {
            choices.hidden = false;
            result.hidden = true;
            dialog.setAttribute('aria-labelledby', 'guide-title');
        }

        open.hidden = false;
        open.addEventListener('click', () => {
            reset();
            dialog.showModal();
        });
        $('.guide-close', dialog).addEventListener('click', () => dialog.close());
        $('.guide-back', dialog).addEventListener('click', () => {
            reset();
            selected.focus();
        });
        $$('[data-service]', choices).forEach(button => {
            button.addEventListener('click', () => {
                selected = button;
                const key = button.dataset.service;
                const card = $(`.svc[href="servicios/${key}.html"]`);
                heading.textContent = card ? $('h3', card).textContent : 'Mantenimiento integral';
                $('p', result).textContent = serviceHints[key];
                const link = $('.guide-service', result);
                link.href = card ? card.href : '#empresa';
                link.textContent = card ? 'Ver qué incluye el servicio' : 'Cómo coordinamos los trabajos';
                choices.hidden = true;
                result.hidden = false;
                dialog.setAttribute('aria-labelledby', heading.id);
                heading.focus();
            });
        });
        $('a.btn', result).addEventListener('click', () => {
            select.value = selected.dataset.service;
            select.dispatchEvent(new Event('input'));
            if (!message.value.trim() || message.value === previousDraft) {
                previousDraft = selected.textContent + '. ';
                message.value = previousDraft;
                message.dispatchEvent(new Event('input'));
            }
        });
        dialog.addEventListener('click', event => {
            const link = event.target.closest('a');
            if (link && !event.ctrlKey && !event.metaKey) dialog.close();
        });
    }

    const Reveal = {
        init() {
            const items = $$('.reveal');
            if (!items.length) return;

            const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            if (reduced || !('IntersectionObserver' in window)) {
                items.forEach(el => el.classList.add('is-visible'));
                return;
            }

            const observer = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add('is-visible');
                        observer.unobserve(entry.target);
                    }
                });
            }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });

            items.forEach(el => observer.observe(el));
        }
    };

    // ===========================================
    // FORMULARIO DE CONTACTO
    // ===========================================
    const ContactForm = {
        messages: {
            valueMissing: {
                name: 'Escribe tu nombre.',
                email: 'Escribe tu correo electrónico.',
                phone: 'Escribe un teléfono de contacto.',
                servicio: 'Elige el servicio que necesitas.',
                mensaje: 'Cuéntanos brevemente qué necesitas.',
                agree: 'Acepta la política de privacidad para poder enviar el formulario.'
            },
            typeMismatch: 'Revisa el correo: debe tener el formato nombre@dominio.es.',
            patternMismatch: 'Escribe entre 9 y 15 cifras, por ejemplo 612 345 678.'
        },

        init() {
            const form = $('#contactForm');
            if (!form) return;
            form.setAttribute('novalidate', '');

            const fields = $$('[required]', form);
            const select = $('#servicio', form);
            const message = $('#mensaje', form);
            const hint = document.createElement('p');
            hint.id = 'message-hint';
            hint.setAttribute('aria-live', 'polite');
            message.before(hint);
            message.setAttribute('aria-describedby', 'message-hint mensaje-error');
            const updateHint = () => {
                hint.textContent = serviceHints[select.value] || '';
                hint.hidden = !hint.textContent;
            };
            select.addEventListener('input', updateHint);
            updateHint();
            initGuide(select, message);

            fields.forEach(field => {
                field.addEventListener('blur', () => this.validate(field));
                field.addEventListener('input', () => {
                    if (field.getAttribute('aria-invalid') === 'true') this.validate(field);
                });
            });

            form.addEventListener('submit', (e) => {
                const invalid = fields.filter(field => !this.validate(field));
                if (invalid.length) {
                    e.preventDefault();
                    invalid[0].focus();
                }
            });
        },

        validate(field) {
            const v = field.validity;
            let message = '';

            if (v.valueMissing || !field.value.trim()) message = this.messages.valueMissing[field.name] || 'Este campo es obligatorio.';
            else if (v.typeMismatch) message = this.messages.typeMismatch;
            else if (v.patternMismatch) message = this.messages.patternMismatch;

            const error = document.getElementById(field.id + '-error');
            if (message) {
                field.setAttribute('aria-invalid', 'true');
                if (error) error.textContent = message;
            } else {
                field.removeAttribute('aria-invalid');
                if (error) error.textContent = '';
            }
            return !message;
        }
    };

    // ===========================================
    // MAPA BAJO DEMANDA
    // ===========================================
    const MapFacade = {
        init() {
            $$('[data-map-src]').forEach(container => {
                this.placeholder = $('.map-load', container);
                container.addEventListener('click', e => {
                    if (e.target.closest('button')) this.load(container, true);
                });
            });
        },

        load(container, focus = false) {
            if ($('iframe', container)) return;
            const iframe = document.createElement('iframe');
            iframe.src = container.dataset.mapSrc;
            iframe.title = container.dataset.mapTitle || 'Mapa';
            iframe.loading = 'lazy';
            iframe.referrerPolicy = 'no-referrer-when-downgrade';
            iframe.allowFullscreen = true;
            container.replaceChildren(iframe);
            if (focus) iframe.focus();
        },

        update(allowed) {
            $$('[data-map-src]').forEach(container => {
                if (allowed) this.load(container);
                else if ($('iframe', container)) container.replaceChildren(this.placeholder);
            });
        }
    };

    // ===========================================
    // AVISO DE COOKIES
    // Solo hay una categoría opcional: el mapa de Google.
    // ===========================================
    const CookieConsent = {
        key: 'caservi_consent',

        init() {
            this.banner = $('#cookieBanner');
            if (!this.banner) return;
            this.mapsInput = $('#cookieMaps');

            $('#cookieAccept').addEventListener('click', () => this.save({ maps: true }));
            $('#cookieReject').addEventListener('click', () => this.save({ maps: false }));
            $('#cookieSave').addEventListener('click', () => this.save({ maps: this.mapsInput.checked }));
            $('#cookieClose').addEventListener('click', () => this.banner.close());
            this.allowed = this.read()?.maps === true;
            MapFacade.update(this.allowed);
            $$('[data-cookie-settings]').forEach(btn => btn.addEventListener('click', () => {
                this.mapsInput.checked = this.allowed;
                this.banner.showModal();
            }));
        },

        read() {
            try {
                return JSON.parse(localStorage.getItem(this.key));
            } catch (e) {
                return null;
            }
        },

        save(consent) {
            try {
                localStorage.setItem(this.key, JSON.stringify({ ...consent, date: new Date().toISOString() }));
            } catch (e) {
                // Sin almacenamiento disponible: la elección vale solo para esta visita
            }
            this.allowed = consent.maps;
            MapFacade.update(this.allowed);
            this.banner.close();
        }
    };

    // ===========================================
    // AÑO DEL PIE
    // ===========================================
    const FooterYear = {
        init() {
            $$('[data-year]').forEach(el => { el.textContent = new Date().getFullYear(); });
        }
    };

    // ===========================================
    // INICIALIZACIÓN
    // ===========================================
    function init() {
        Header.init();
        MobileMenu.init();
        ActiveLink.init();
        Reveal.init();
        ContactForm.init();
        MapFacade.init();
        CookieConsent.init();
        FooterYear.init();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
