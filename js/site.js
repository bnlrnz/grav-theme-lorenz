(function () {
    'use strict';

    function initHeader() {
        var header = document.getElementById('header');
        if (!header) {
            return;
        }

        function update() {
            header.classList.toggle('scrolled', window.scrollY > 40);
        }

        update();
        window.addEventListener('scroll', update, { passive: true });
    }

    function initMobileMenu() {
        var toggle = document.getElementById('toggle');
        var overlay = document.getElementById('overlay');
        if (!toggle || !overlay) {
            return;
        }

        function setOpen(open) {
            toggle.classList.toggle('active', open);
            overlay.classList.toggle('is-open', open);
            overlay.setAttribute('aria-hidden', String(!open));
            toggle.setAttribute('aria-expanded', String(open));
            toggle.setAttribute('aria-label', open ? 'Menü schließen' : 'Menü öffnen');
            document.body.classList.toggle('mobile-nav-open', open);
        }

        toggle.addEventListener('click', function () {
            setOpen(!overlay.classList.contains('is-open'));
        });

        overlay.querySelectorAll('a').forEach(function (link) {
            link.addEventListener('click', function () {
                setOpen(false);
            });
        });

        document.addEventListener('keydown', function (event) {
            if (event.key === 'Escape' && overlay.classList.contains('is-open')) {
                setOpen(false);
                toggle.focus();
            }
        });

        window.addEventListener('resize', function () {
            if (window.innerWidth > 900 && overlay.classList.contains('is-open')) {
                setOpen(false);
            }
        });
    }

    function initGallery() {
        var items = Array.prototype.slice.call(document.querySelectorAll('.gallery-item'));
        if (!items.length) {
            return;
        }

        var lightbox = document.createElement('div');
        lightbox.className = 'lightbox';
        lightbox.hidden = true;
        lightbox.setAttribute('role', 'dialog');
        lightbox.setAttribute('aria-modal', 'true');
        lightbox.setAttribute('aria-label', 'Bildergalerie');
        lightbox.innerHTML =
            '<div class="lightbox__dialog">' +
                '<div class="lightbox__top">' +
                    '<span class="lightbox__counter" aria-live="polite"></span>' +
                    '<button class="lightbox__close" type="button" aria-label="Schließen">&times;</button>' +
                '</div>' +
                '<div class="lightbox__stage">' +
                    '<button class="lightbox__prev lightbox__nav" type="button" aria-label="Vorheriges Bild">&#8249;</button>' +
                    '<img class="lightbox__img" alt="">' +
                    '<button class="lightbox__next lightbox__nav" type="button" aria-label="Nächstes Bild">&#8250;</button>' +
                '</div>' +
                '<p class="lightbox__caption"></p>' +
            '</div>';
        document.body.appendChild(lightbox);

        var img = lightbox.querySelector('.lightbox__img');
        var caption = lightbox.querySelector('.lightbox__caption');
        var counter = lightbox.querySelector('.lightbox__counter');
        var closeButton = lightbox.querySelector('.lightbox__close');
        var prevButton = lightbox.querySelector('.lightbox__prev');
        var nextButton = lightbox.querySelector('.lightbox__next');
        var current = 0;
        var lastFocus = null;
        var closeTimer = null;
        var touchStartX = null;

        function show(index) {
            current = (index + items.length) % items.length;
            var item = items[current];
            var thumb = item.querySelector('img');
            var full = item.getAttribute('href') || (thumb ? thumb.getAttribute('src') : '');
            var text = item.getAttribute('data-caption') || (thumb ? thumb.getAttribute('alt') : '') || '';

            img.src = full;
            img.alt = text;
            caption.textContent = text;
            caption.hidden = text === '';
            counter.textContent = (current + 1) + ' / ' + items.length;
        }

        function open(index) {
            if (closeTimer) {
                window.clearTimeout(closeTimer);
                closeTimer = null;
            }
            lastFocus = document.activeElement;
            show(index);
            lightbox.hidden = false;
            window.requestAnimationFrame(function () {
                lightbox.classList.add('is-open');
            });
            document.body.classList.add('lightbox-open');
            closeButton.focus();
        }

        function close() {
            lightbox.classList.remove('is-open');
            document.body.classList.remove('lightbox-open');
            closeTimer = window.setTimeout(function () {
                lightbox.hidden = true;
            }, 220);
            if (lastFocus && typeof lastFocus.focus === 'function') {
                lastFocus.focus();
            }
        }

        items.forEach(function (item, index) {
            item.addEventListener('click', function (event) {
                if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
                    return;
                }
                event.preventDefault();
                open(index);
            });
        });

        closeButton.addEventListener('click', close);
        prevButton.addEventListener('click', function () { show(current - 1); });
        nextButton.addEventListener('click', function () { show(current + 1); });

        lightbox.addEventListener('click', function (event) {
            if (event.target === lightbox) {
                close();
            }
        });

        document.addEventListener('keydown', function (event) {
            if (lightbox.hidden) {
                return;
            }
            if (event.key === 'Escape') {
                close();
            } else if (event.key === 'ArrowLeft') {
                show(current - 1);
            } else if (event.key === 'ArrowRight') {
                show(current + 1);
            }
        });

        lightbox.addEventListener('touchstart', function (event) {
            touchStartX = event.touches[0].clientX;
        }, { passive: true });

        lightbox.addEventListener('touchend', function (event) {
            if (touchStartX === null) {
                return;
            }
            var delta = event.changedTouches[0].clientX - touchStartX;
            if (Math.abs(delta) > 50) {
                show(current + (delta < 0 ? 1 : -1));
            }
            touchStartX = null;
        }, { passive: true });
    }

    function initRecaptchaGates() {
        var gates = Array.prototype.slice.call(document.querySelectorAll('[data-lorenz-recaptcha]'));

        gates.forEach(function (gate) {
            var form = gate.closest('form') || document.getElementById(gate.getAttribute('data-form-id'));
            if (!form) {
                return;
            }

            var checkbox = gate.querySelector('[data-recaptcha-consent]');
            var status = gate.querySelector('[data-recaptcha-status]');
            var tokenInput = gate.querySelector('[data-recaptcha-token]');
            var siteKey = gate.getAttribute('data-site-key');
            var action = gate.getAttribute('data-action');
            var scriptPromise = null;
            var submitting = false;

            if (!checkbox || !status || !tokenInput || !siteKey) {
                return;
            }

            function setStatus(message, type) {
                status.textContent = message;
                status.classList.toggle('is-error', type === 'error');
                status.classList.toggle('is-ok', type === 'ok');
            }

            function loadScript() {
                if (window.grecaptcha && typeof window.grecaptcha.execute === 'function') {
                    return Promise.resolve();
                }
                if (scriptPromise) {
                    return scriptPromise;
                }

                scriptPromise = new Promise(function (resolve, reject) {
                    var script = document.createElement('script');
                    script.src = 'https://www.google.com/recaptcha/api.js?render=' + encodeURIComponent(siteKey) + '&hl=de';
                    script.async = true;
                    script.defer = true;
                    script.onload = function () {
                        if (window.grecaptcha && typeof window.grecaptcha.ready === 'function') {
                            window.grecaptcha.ready(function () {
                                resolve();
                            });
                        } else {
                            resolve();
                        }
                    };
                    script.onerror = function () {
                        scriptPromise = null;
                        reject(new Error('reCAPTCHA script failed to load'));
                    };
                    document.head.appendChild(script);
                });

                return scriptPromise;
            }

            checkbox.addEventListener('change', function () {
                if (checkbox.checked) {
                    setStatus('Google reCAPTCHA wird geladen …');
                    loadScript().then(function () {
                        setStatus('Google reCAPTCHA ist aktiv. Die Prüfung erfolgt beim Absenden.', 'ok');
                    }).catch(function () {
                        checkbox.checked = false;
                        setStatus('Google reCAPTCHA konnte nicht geladen werden. Bitte schreiben Sie direkt an kontakt@lorenzjoerg.de.', 'error');
                    });
                } else {
                    tokenInput.value = '';
                    setStatus('Google reCAPTCHA wird erst nach Ihrer Einwilligung geladen.');
                }
            });

            form.addEventListener('submit', function (event) {
                if (submitting) {
                    return;
                }

                event.preventDefault();

                if (!checkbox.checked) {
                    setStatus('Bitte willigen Sie in die Nutzung von Google reCAPTCHA ein, damit das Formular gesendet werden kann.', 'error');
                    checkbox.focus();
                    return;
                }

                setStatus('Google reCAPTCHA wird geladen …');
                loadScript().then(function () {
                    return new Promise(function (resolve, reject) {
                        window.grecaptcha.ready(function () {
                            window.grecaptcha.execute(siteKey, { action: action }).then(resolve).catch(reject);
                        });
                    });
                }).then(function (token) {
                    tokenInput.value = token;
                    setStatus('Verifizierung abgeschlossen.', 'ok');
                    submitting = true;
                    if (typeof form.requestSubmit === 'function') {
                        form.requestSubmit();
                    } else {
                        form.submit();
                    }
                }).catch(function () {
                    submitting = false;
                    setStatus('Die reCAPTCHA-Prüfung ist fehlgeschlagen. Bitte schreiben Sie direkt an kontakt@lorenzjoerg.de.', 'error');
                });
            });
        });
    }

    function init() {
        initHeader();
        initMobileMenu();
        initGallery();
        initRecaptchaGates();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
