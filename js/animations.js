const gsapAnimations = (function () {
    const enabled = typeof window.gsap !== 'undefined' &&
        typeof window.ScrollTrigger !== 'undefined' &&
        !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!enabled) {
        return {
            playIntro() {},
            swapProjects(direction, render) { render(); }
        };
    }

    gsap.registerPlugin(ScrollTrigger);
    document.documentElement.classList.add('has-gsap');

    const EASE = 'expo.out';
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const sections = ['.container', '.games-section', '.tech-stack', '.projects'];
    const heroParts = ['.coder-avatar-wrap', '.coder-name', '.coder-description', '.social-app'];
    const statusCards = '.profile-section, .spotify-card, .lyrics-card, .activities-container';

    splitHeadings();
    const descriptionChars = splitDescription();

    gsap.set('.coder', { autoAlpha: 0, y: 24 });
    gsap.set('.navbar', { autoAlpha: 0 });
    gsap.set(heroParts, { autoAlpha: 0 });
    gsap.set(sections, { autoAlpha: 0, y: 40 });
    gsap.set(statusCards, { autoAlpha: 0, y: 30, scale: 0.97 });
    gsap.set('.games-list li', { autoAlpha: 0, y: 30, rotateY: -35, transformPerspective: 800 });
    gsap.set('.tech-group', { autoAlpha: 0, y: 24, scale: 0.96 });
    gsap.set('.tech-list li', { autoAlpha: 0, scale: 0.6 });
    gsap.set('.split-char', { autoAlpha: 0, yPercent: 110, rotateX: -80 });

    let played = false;

    const CHAR_HIDDEN = { autoAlpha: 0, yPercent: 110, rotateX: -80 };
    const CHAR_SHOWN = { autoAlpha: 1, yPercent: 0, rotateX: 0, duration: 0.8, ease: 'back.out(2)' };

    function splitWords(container, text) {
        const chars = [];
        text.split(/(\s+)/).forEach((word) => {
            if (!word) return;
            if (/^\s+$/.test(word)) {
                container.appendChild(document.createTextNode(' '));
                return;
            }
            const wordSpan = document.createElement('span');
            wordSpan.className = 'split-word';
            [...word].forEach((char) => {
                const charSpan = document.createElement('span');
                charSpan.className = 'split-char';
                charSpan.textContent = char;
                wordSpan.appendChild(charSpan);
                chars.push(charSpan);
            });
            container.appendChild(wordSpan);
        });
        return chars;
    }

    function splitHeadings() {
        document.querySelectorAll('.section-container h2').forEach((heading) => {
            const text = heading.textContent.trim();
            heading.textContent = '';
            const readable = document.createElement('span');
            readable.className = 'sr-text';
            readable.textContent = text;
            const visual = document.createElement('span');
            visual.setAttribute('aria-hidden', 'true');
            splitWords(visual, text);
            heading.append(readable, visual);
        });
    }

    function splitDescription() {
        const description = document.querySelector('.coder-description');
        if (!description) return [];

        const lines = [''];
        description.childNodes.forEach((node) => {
            if (node.nodeName === 'BR') lines.push('');
            else lines[lines.length - 1] += node.textContent;
        });
        const cleanLines = lines.map((line) => line.replace(/\s+/g, ' ').trim()).filter(Boolean);
        if (!cleanLines.length) return [];
        description.textContent = '';

        const readable = document.createElement('span');
        readable.className = 'sr-text';
        readable.textContent = cleanLines.join(' ');

        const visual = document.createElement('span');
        visual.setAttribute('aria-hidden', 'true');

        const chars = [];
        cleanLines.forEach((line, index) => {
            if (index > 0) visual.appendChild(document.createElement('br'));
            chars.push(...splitWords(visual, line));
        });

        description.append(readable, visual);
        return chars;
    }

    function playIntro() {
        if (played) return;
        played = true;

        gsap.timeline({ defaults: { ease: EASE, duration: 0.9 } })
            .fromTo('.navbar',
                { autoAlpha: 0, xPercent: -50, x: 0, y: -90 },
                { autoAlpha: 1, y: 0, duration: 1, clearProps: 'transform' })
            .to('.coder', { autoAlpha: 1, y: 0, duration: 1, clearProps: 'transform' }, 0)
            .add(heroTimeline(), 0.3)
            .add(() => {
                floatAvatar();
                heroParallax();
                replayHeroOnReturn();
                scrollProgress();
                revealSectionsOnScroll();
                pressAnimations();
                if (finePointer) {
                    magneticSocials();
                    tiltGames();
                }
            }, '-=0.5');
    }

    function heroTimeline() {
        const tl = gsap.timeline({ defaults: { ease: EASE, duration: 0.9 } })
            .fromTo('.coder-avatar-wrap',
                { autoAlpha: 0, scale: 0.6, rotate: -12 },
                { autoAlpha: 1, scale: 1, rotate: 0, duration: 1.1, ease: 'back.out(1.7)', overwrite: 'auto' })
            .fromTo('.coder-name',
                { autoAlpha: 0, scale: 0.92, filter: 'blur(8px)' },
                { autoAlpha: 1, scale: 1, filter: 'blur(0px)', clearProps: 'filter', overwrite: 'auto' }, 0.4)
            .fromTo('.social-app',
                { autoAlpha: 0, scale: 0.8 },
                { autoAlpha: 1, scale: 1, stagger: 0.08, ease: 'back.out(2)', overwrite: 'auto' }, 0.6);
        if (descriptionChars.length) {
            tl.set('.coder-description', { autoAlpha: 1 }, 0.5)
                .fromTo(descriptionChars, CHAR_HIDDEN, { ...CHAR_SHOWN, stagger: 0.02, overwrite: 'auto' }, 0.5);
        }
        return tl;
    }

    function replayHeroOnReturn() {
        let replay = null;
        ScrollTrigger.create({
            trigger: '.coder',
            start: 'top bottom',
            end: 'bottom top',
            onLeave: () => {
                if (replay) replay.kill();
                replay = heroTimeline().pause(0);
            },
            onEnterBack: () => {
                if (replay && replay.progress() === 0) replay.play();
            }
        });
    }

    function pressAnimations() {
        const PRESSABLE = 'a[href], button, [role="button"], [role="link"], [role="tab"], [role="radio"], [role="menuitem"], label, summary, .tech-list li';
        const IGNORE = '.scroll-progress, .lyrics-container, input[type="range"], input[type="text"], textarea, select';
        const managed = new Set([
            ...document.querySelectorAll('.coder-avatar-wrap, .social-app, .games-list li')
        ]);
        let pressed = null;

        function findTarget(e) {
            if (!(e.target instanceof Element) || e.target.closest(IGNORE)) return null;
            const el = e.target.closest(PRESSABLE);
            if (!el || el.disabled || el.getAttribute('aria-disabled') === 'true') return null;
            return el;
        }

        function pressScale(el) {
            const rect = el.getBoundingClientRect();
            return 1 - Math.min(0.08, 6 / Math.max(rect.width, rect.height, 1));
        }

        function release(el) {
            gsap.to(el, {
                scale: 1,
                duration: 0.6,
                ease: 'elastic.out(1.1, 0.4)',
                overwrite: 'auto',
                onComplete: () => {
                    if (!managed.has(el) && !gsap.isTweening(el)) gsap.set(el, { clearProps: 'transform' });
                }
            });
        }

        document.addEventListener('pointerdown', (e) => {
            if (e.button !== 0) return;
            const el = findTarget(e);
            if (!el) return;
            pressed = el;
            gsap.to(el, { scale: pressScale(el), duration: 0.12, ease: 'power2.out', overwrite: 'auto' });
        });

        const endPress = () => {
            if (!pressed) return;
            release(pressed);
            pressed = null;
        };
        document.addEventListener('pointerup', endPress);
        document.addEventListener('pointercancel', endPress);
        window.addEventListener('blur', endPress);

        document.addEventListener('keydown', (e) => {
            if (e.repeat || (e.key !== 'Enter' && e.key !== ' ')) return;
            const el = findTarget(e);
            if (!el) return;
            gsap.to(el, {
                scale: pressScale(el),
                duration: 0.1,
                ease: 'power2.out',
                overwrite: 'auto',
                onComplete: () => release(el)
            });
        });
    }

    function floatAvatar() {
        gsap.to('.coder-avatar-wrap', {
            y: -8, duration: 2.4, ease: 'sine.inOut', repeat: -1, yoyo: true
        });
    }

    function heroParallax() {
        gsap.to(['.coder-name', '.coder-description', '.social-apps'], {
            y: (i) => (i + 1) * -18,
            ease: 'none',
            scrollTrigger: { trigger: '.coder', start: 'top top', end: 'bottom top', scrub: 0.6 }
        });
    }

    function scrollProgress() {
        const bar = document.createElement('div');
        bar.className = 'scroll-progress';
        bar.setAttribute('aria-hidden', 'true');
        const canvas = document.createElement('canvas');
        bar.appendChild(canvas);
        document.body.appendChild(bar);
        const ctx = canvas.getContext('2d');

        const STROKE = 4;
        const AMPLITUDE = 3;
        const WAVELENGTH = 26;
        const GAP = 5;
        const THUMB_WIDTH = 4;
        const THUMB_HEIGHT = 16;
        const IDLE_DELAY = 0.35;

        const state = { progress: 0, amplitude: 0, phase: 0 };
        const colors = { active: '', track: '' };
        let width = 0;
        let height = 0;
        let dpr = 1;
        let lastScrollTime = -Infinity;
        let lastProgress = getScrollProgress();
        let colorFrame = 0;
        let dirty = true;
        let dragging = false;

        state.progress = lastProgress;
        const setProgress = gsap.quickTo(state, 'progress', { duration: 0.35, ease: 'power3.out' });

        function getScrollProgress() {
            const max = document.documentElement.scrollHeight - window.innerHeight;
            return max > 0 ? Math.min(Math.max(window.scrollY / max, 0), 1) : 0;
        }

        function readColors() {
            const styles = getComputedStyle(document.documentElement);
            const active = styles.getPropertyValue('--md-sys-color-primary').trim();
            const track = styles.getPropertyValue('--md-sys-color-secondary-container').trim();
            if (active !== colors.active || track !== colors.track) {
                colors.active = active;
                colors.track = track;
                dirty = true;
            }
        }

        function resize() {
            dpr = window.devicePixelRatio || 1;
            width = bar.clientHeight;
            height = bar.clientWidth;
            canvas.width = Math.round(height * dpr);
            canvas.height = Math.round(width * dpr);
            dirty = true;
        }

        function draw() {
            ctx.setTransform(0, dpr, dpr, 0, 0, 0);
            ctx.clearRect(0, 0, width, height);
            ctx.lineCap = 'round';
            ctx.lineWidth = STROKE;

            const mid = height / 2;
            const start = STROKE / 2;
            const end = width - STROKE / 2;
            const x = start + (end - start) * state.progress;
            const activeEnd = x - GAP - THUMB_WIDTH / 2;
            const trackStart = x + GAP + THUMB_WIDTH / 2;

            if (activeEnd > start) {
                ctx.strokeStyle = colors.active;
                ctx.beginPath();
                for (let px = start; px <= activeEnd; px += 1) {
                    const ramp = Math.min(1, (px - start) / WAVELENGTH);
                    const y = mid + Math.sin((px / WAVELENGTH) * Math.PI * 2 - state.phase) * state.amplitude * ramp;
                    if (px === start) ctx.moveTo(px, y);
                    else ctx.lineTo(px, y);
                }
                ctx.stroke();
            }

            if (trackStart < end) {
                ctx.strokeStyle = colors.track;
                ctx.beginPath();
                ctx.moveTo(trackStart, mid);
                ctx.lineTo(end, mid);
                ctx.stroke();

                ctx.fillStyle = colors.active;
                ctx.beginPath();
                ctx.arc(end - STROKE / 2, mid, STROKE / 2, 0, Math.PI * 2);
                ctx.fill();
            }

            ctx.fillStyle = colors.active;
            ctx.beginPath();
            ctx.roundRect(x - THUMB_WIDTH / 2, mid - THUMB_HEIGHT / 2, THUMB_WIDTH, THUMB_HEIGHT, THUMB_WIDTH / 2);
            ctx.fill();
        }

        function scrollToPointer(e) {
            const rect = bar.getBoundingClientRect();
            const ratio = Math.min(Math.max((e.clientY - rect.top) / rect.height, 0), 1);
            const max = document.documentElement.scrollHeight - window.innerHeight;
            window.scrollTo({ top: ratio * max, behavior: 'instant' });
        }

        bar.addEventListener('pointerdown', (e) => {
            dragging = true;
            bar.classList.add('dragging');
            bar.setPointerCapture(e.pointerId);
            scrollToPointer(e);
        });
        bar.addEventListener('pointermove', (e) => {
            if (dragging) scrollToPointer(e);
        });
        const stopDrag = (e) => {
            dragging = false;
            bar.classList.remove('dragging');
            if (bar.hasPointerCapture(e.pointerId)) bar.releasePointerCapture(e.pointerId);
        };
        bar.addEventListener('pointerup', stopDrag);
        bar.addEventListener('pointercancel', stopDrag);

        window.addEventListener('resize', resize);
        resize();
        readColors();

        gsap.ticker.add((time) => {
            if (++colorFrame % 30 === 0) readColors();

            const progress = getScrollProgress();
            if (progress !== lastProgress) {
                lastProgress = progress;
                lastScrollTime = time;
                setProgress(progress);
            }

            const moving = dragging || time - lastScrollTime < IDLE_DELAY;
            const targetAmplitude = moving ? AMPLITUDE : 0;
            const prevAmplitude = state.amplitude;
            state.amplitude += (targetAmplitude - state.amplitude) * 0.12;
            if (Math.abs(state.amplitude - targetAmplitude) < 0.01) state.amplitude = targetAmplitude;

            if (state.amplitude > 0) {
                state.phase += 0.12;
                dirty = true;
            }
            if (state.amplitude !== prevAmplitude) dirty = true;

            if (dirty || gsap.isTweening(state)) {
                draw();
                dirty = false;
            }
        });

        gsap.fromTo(bar, { autoAlpha: 0, x: 12 }, { autoAlpha: 1, x: 0, duration: 0.8, ease: EASE });
    }

    function revealSectionsOnScroll() {
        sections.forEach((selector) => {
            const el = document.querySelector(selector);
            if (!el) return;
            reveal(el, el, 'top 88%',
                { autoAlpha: 0, y: 40 },
                { y: 0, duration: 1, clearProps: 'transform' });
            const chars = el.querySelectorAll('h2 .split-char');
            if (chars.length) {
                reveal(el, chars, 'top 88%', CHAR_HIDDEN, { ...CHAR_SHOWN, stagger: 0.04, delay: 0.15 });
            }
        });

        revealChildren('.container', statusCards,
            { autoAlpha: 0, y: 30, scale: 0.97 },
            { y: 0, scale: 1, stagger: 0.12, clearProps: 'transform' });
        revealChildren('.games-list', 'li',
            { autoAlpha: 0, y: 30, rotateY: -35, transformPerspective: 800 },
            { y: 0, rotateY: 0, duration: 1, stagger: 0.09, ease: 'back.out(1.4)', clearProps: 'transform' });
        revealChildren('.tech-groups', '.tech-group',
            { autoAlpha: 0, y: 24, scale: 0.96 },
            { y: 0, scale: 1, stagger: 0.1, clearProps: 'transform' });
        revealChildren('.tech-groups', '.tech-list li',
            { autoAlpha: 0, scale: 0.6 },
            { scale: 1, duration: 0.6, stagger: 0.03, ease: 'back.out(2.5)', delay: 0.25, clearProps: 'transform' });

        ScrollTrigger.refresh();
        revealPlayers.forEach(({ playZone, play }) => {
            if (playZone.isActive) play();
        });
    }

    const revealPlayers = [];

    function reveal(trigger, targets, start, fromVars, toVars) {
        const tween = gsap.fromTo(targets, fromVars, {
            autoAlpha: 1,
            duration: 0.8,
            ease: EASE,
            ...toVars,
            paused: true
        });
        const play = () => {
            if (tween.progress() === 0 && !tween.isActive()) tween.play();
        };
        const reset = () => tween.pause(0);

        const playZone = ScrollTrigger.create({
            trigger,
            start,
            end: 'bottom 12%',
            onEnter: play,
            onEnterBack: play
        });
        ScrollTrigger.create({
            trigger,
            start: 'top bottom',
            end: 'bottom top',
            onLeave: reset,
            onLeaveBack: reset
        });
        revealPlayers.push({ playZone, play });
    }

    function revealChildren(parentSelector, childSelector, fromVars, toVars) {
        const parent = document.querySelector(parentSelector);
        if (!parent) return;
        const children = parent.querySelectorAll(childSelector);
        if (!children.length) return;
        reveal(parent, children, 'top 85%', fromVars, toVars);
    }

    function magneticSocials() {
        document.querySelectorAll('.social-app').forEach((app) => {
            const moveX = gsap.quickTo(app, 'x', { duration: 0.4, ease: 'power3.out' });
            const moveY = gsap.quickTo(app, 'y', { duration: 0.4, ease: 'power3.out' });
            app.addEventListener('pointermove', (e) => {
                const rect = app.getBoundingClientRect();
                moveX((e.clientX - rect.left - rect.width / 2) * 0.35);
                moveY((e.clientY - rect.top - rect.height / 2) * 0.35);
            });
            app.addEventListener('pointerleave', () => {
                gsap.to(app, { x: 0, y: 0, duration: 0.7, ease: 'elastic.out(1, 0.4)' });
            });
        });
    }

    function tiltGames() {
        document.querySelectorAll('.games-list li').forEach((card) => {
            const rotX = gsap.quickTo(card, 'rotateX', { duration: 0.5, ease: 'power3.out' });
            const rotY = gsap.quickTo(card, 'rotateY', { duration: 0.5, ease: 'power3.out' });
            card.addEventListener('pointerenter', () => {
                gsap.set(card, { transformPerspective: 700 });
            });
            card.addEventListener('pointermove', (e) => {
                const rect = card.getBoundingClientRect();
                const px = (e.clientX - rect.left) / rect.width - 0.5;
                const py = (e.clientY - rect.top) / rect.height - 0.5;
                rotY(px * 18);
                rotX(py * -18);
            });
            card.addEventListener('pointerleave', () => {
                gsap.to(card, { rotateX: 0, rotateY: 0, duration: 0.8, ease: 'elastic.out(1, 0.5)' });
            });
        });
    }

    let projectsSwap = null;
    const randomBetween = (min, max) => () => gsap.utils.random(min, max);
    const cardPerspective = (index, card) => Math.max(1200, card.offsetWidth * 3);

    const projectVariants = [
        {
            exit: (d) => ({ x: -60 * d, rotateY: -12 * d, scale: 0.94, filter: 'blur(6px)' }),
            enter: (d) => ({ x: 80 * d, rotateY: 18 * d, scale: 0.88, filter: 'blur(8px)' }),
            perspective: 900,
            ease: 'expo.out',
            stagger: (d) => ({ each: 0.08, from: d < 0 ? 'end' : 'start' })
        },
        {
            exit: () => ({ rotateX: 70, y: -10, transformOrigin: '50% 0%' }),
            enter: () => ({ rotateX: -70, y: 20, transformOrigin: '50% 0%' }),
            ease: 'power3.out',
            duration: 0.9,
            stagger: () => ({ each: 0.09, from: 'start' })
        },
        {
            exit: () => ({ scale: 0.85, filter: 'blur(10px)' }),
            enter: () => ({ scale: 0.7, filter: 'blur(10px)' }),
            ease: 'expo.out',
            stagger: () => ({ each: 0.07, from: 'center' })
        },
        {
            exit: () => ({ y: 60, rotate: randomBetween(-8, 8) }),
            enter: () => ({ y: -140, rotate: randomBetween(-10, 10) }),
            ease: 'bounce.out',
            duration: 1,
            stagger: () => ({ each: 0.1, from: 'random' })
        },
        {
            exit: (d) => ({ rotateY: 70 * d, scale: 0.95 }),
            enter: (d) => ({ rotateY: -70 * d, scale: 0.95 }),
            ease: 'power3.out',
            stagger: (d) => ({ each: 0.1, from: d < 0 ? 'end' : 'start' })
        },
        {
            exit: () => ({ x: randomBetween(-80, 80), y: randomBetween(-40, 40), rotate: randomBetween(-15, 15), scale: 0.85 }),
            enter: () => ({ x: randomBetween(-100, 100), y: randomBetween(60, 120), rotate: randomBetween(-18, 18), scale: 0.85 }),
            ease: 'expo.out',
            duration: 1,
            stagger: () => ({ each: 0.06, from: 'random' })
        },
        {
            exit: (d) => ({ x: -120 * d, skewX: 20 * d, filter: 'blur(4px)' }),
            enter: (d) => ({ x: 140 * d, skewX: -25 * d, filter: 'blur(4px)' }),
            ease: 'expo.out',
            stagger: (d) => ({ each: 0.06, from: d < 0 ? 'end' : 'start' })
        },
        {
            exit: () => ({ y: -30, scale: 0.95, filter: 'blur(12px)' }),
            enter: () => ({ y: 60, scale: 0.92, filter: 'blur(14px)' }),
            ease: 'power4.out',
            duration: 1,
            stagger: () => ({ each: 0.08, grid: 'auto', from: 'center' })
        },
        {
            exit: () => ({ scale: 0.5, rotate: randomBetween(-20, 20) }),
            enter: () => ({ scale: 0.5, rotate: randomBetween(-20, 20) }),
            ease: 'back.out(1.3)',
            duration: 0.75,
            stagger: () => ({ each: 0.07, grid: 'auto', from: 'random' })
        }
    ];

    let variantBag = [];
    let lastVariant = null;

    function nextProjectVariant() {
        if (!variantBag.length) {
            variantBag = gsap.utils.shuffle(projectVariants.slice());
            const top = variantBag.length - 1;
            if (variantBag.length > 1 && variantBag[top] === lastVariant) {
                [variantBag[0], variantBag[top]] = [variantBag[top], variantBag[0]];
            }
        }
        lastVariant = variantBag.pop();
        return lastVariant;
    }

    function swapProjects(direction, render) {
        const grid = document.getElementById('projectGrid');
        if (!grid) {
            render();
            return;
        }

        if (projectsSwap) projectsSwap.kill();
        gsap.killTweensOf(grid);

        const oldCards = [...grid.querySelectorAll('.project-card')];
        const startHeight = grid.offsetHeight;
        const dir = direction || 1;
        const variant = nextProjectVariant();

        const enter = () => {
            render();
            gsap.set(grid, { clearProps: 'height,overflow' });
            const cards = [...grid.querySelectorAll('.project-card')];
            const endHeight = grid.offsetHeight;

            if (startHeight && endHeight !== startHeight) {
                gsap.fromTo(grid,
                    { height: startHeight, overflow: 'hidden' },
                    { height: endHeight, duration: 0.5, ease: 'power3.out', clearProps: 'height,overflow' });
            }

            if (!cards.length) {
                projectsSwap = null;
                return;
            }

            const parts = (selector) => cards.flatMap((card) => [...card.querySelectorAll(selector)]);
            const from = { autoAlpha: 0, transformPerspective: variant.perspective || cardPerspective, ...variant.enter(dir) };

            projectsSwap = gsap.timeline({ onComplete: () => { projectsSwap = null; } })
                .fromTo(cards, from, {
                    autoAlpha: 1,
                    x: 0,
                    y: 0,
                    rotate: 0,
                    rotateX: 0,
                    rotateY: 0,
                    skewX: 0,
                    scale: 1,
                    filter: 'blur(0px)',
                    duration: variant.duration || 0.8,
                    ease: variant.ease,
                    stagger: variant.stagger(dir),
                    clearProps: 'transform,filter,transformOrigin'
                })
                .fromTo(parts('h3, p'),
                    { autoAlpha: 0, y: 14 },
                    { autoAlpha: 1, y: 0, duration: 0.55, ease: 'power3.out', stagger: 0.03, clearProps: 'transform' }, 0.15)
                .fromTo(parts('.project-tech-chip'),
                    { autoAlpha: 0, scale: 0 },
                    { autoAlpha: 1, scale: 1, duration: 0.5, ease: 'back.out(2.6)', stagger: 0.025, clearProps: 'transform' }, 0.3)
                .fromTo(parts('.project-links a'),
                    { autoAlpha: 0, y: 12, scale: 0.9 },
                    { autoAlpha: 1, y: 0, scale: 1, duration: 0.5, ease: 'back.out(2)', stagger: 0.04, clearProps: 'transform' }, 0.35);
        };

        if (!oldCards.length) {
            enter();
            return;
        }

        projectsSwap = gsap.timeline({ onComplete: enter })
            .to(oldCards, {
                autoAlpha: 0,
                transformPerspective: variant.perspective || cardPerspective,
                ...variant.exit(dir),
                duration: 0.28,
                ease: 'power2.in',
                stagger: { each: 0.03, from: dir < 0 ? 'end' : 'start' },
                overwrite: 'auto'
            });
    }

    return { playIntro, swapProjects };
})();
