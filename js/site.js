/* Narrativa visual: GSAP + ScrollTrigger.
   A bola sai da mão da atleta, cobre a tela, encaixa no leão e percorre a jogada. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const POS = {
    ponteiro: ['Ponteiro', 'Ataca pela ponta e recebe o saque. Está no jogo do primeiro ao último toque.'],
    central: ['Central', 'Fecha o meio da rede. Bloqueia primeiro, ataca rápido e puxa a marcação.'],
    oposto: ['Oposto', 'Joga do lado contrário ao levantador e vira a bola quando o ponto aperta.'],
    libero: ['Líbero', 'Vive no fundo da quadra. Recebe, defende e não deixa a bola morrer.'],
    naosei: ['Ainda não sei', 'Tudo bem começar por aqui. Marque esta opção na ficha e conte sua história para a comissão técnica.'],
    levantador: ['Levantador', 'Pensa o jogo. Toda jogada passa pelas mãos de quem levanta.']
  };
  const calmo = matchMedia('(prefers-reduced-motion:reduce)').matches || !window.gsap;

  /* rede ao fundo do leão */
  { let d = ''; for (let i = 0; i <= 20; i++) d += `M${i * 80} 0Q${i * 80 + 26} 500 ${i * 80} 1000`; for (let j = 0; j <= 12; j++) d += `M0 ${j * 84}Q800 ${j * 84 + 38} 1600 ${j * 84}`;
    $$('.rede').forEach(r => { const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', d); p.setAttribute('vector-effect', 'non-scaling-stroke'); r.append(p); }); }

  /* quadra interativa */
  const pontos = $$('.ponto'), marca = $('.marca-pos'), nome = $('.posicao-nome strong'), desc = $('.posicao-info p');
  let escolhida = 'levantador';
  pontos.forEach(b => b.addEventListener('click', () => {
    escolhida = b.dataset.pos; pontos.forEach(o => o.setAttribute('aria-pressed', o === b)); window.escolherPosicao?.(escolhida);
    const troca = () => { nome.textContent = POS[escolhida][0]; desc.textContent = POS[escolhida][1]; };
    if (calmo) { marca.style.left = b.style.left; marca.style.top = b.style.top; troca(); return; }
    gsap.to(marca, { left: b.style.left, top: b.style.top, duration: .7, ease: 'power4.inOut' });
    gsap.fromTo(marca, { scale: 1 }, { scale: 1.25, yoyo: true, repeat: 1, duration: .35, ease: 'power2.inOut' });
    gsap.timeline({ defaults: { overwrite: true } }).to(nome, { yPercent: -110, duration: .28, ease: 'power3.in' }).add(troca).fromTo(nome, { yPercent: 110 }, { yPercent: 0, duration: .5, ease: 'power4.out' });
  }));
  $('#usar-posicao').addEventListener('click', () => window.escolherPosicao?.(escolhida));

  /* setas da galeria no celular */
  const janela = $('.jogada-janela');
  const irQuadro = d => { const q = $$('.quadro'), c = janela.scrollLeft + janela.clientWidth / 2; let i = q.findIndex(e => e.offsetLeft + e.offsetWidth > c); i = Math.max(0, Math.min(q.length - 1, (i < 0 ? q.length - 1 : i) + d)); janela.scrollTo({ left: q[i].offsetLeft - (janela.clientWidth - q[i].offsetWidth) / 2, behavior: calmo ? 'auto' : 'smooth' }); };
  $$('[data-ir]').forEach(b => b.addEventListener('click', () => irQuadro(+b.dataset.ir)));
  janela.addEventListener('keydown', e => { if (janela.scrollWidth > janela.clientWidth + 5 && getComputedStyle(janela).overflowX === 'auto' && /Arrow(Left|Right)/.test(e.key)) { e.preventDefault(); irQuadro(e.key === 'ArrowRight' ? 1 : -1); } });

  if (calmo) { $('.abertura').remove(); return; }

  gsap.registerPlugin(ScrollTrigger, DrawSVGPlugin, MotionPathPlugin);
  ScrollTrigger.config({ ignoreMobileResize: true });
  gsap.defaults({ ease: 'power3.out' });
  const mm = gsap.matchMedia();

  /* rolagem suave só em computador */
  let lenis;
  if (matchMedia('(hover:hover) and (pointer:fine) and (min-width:900px)').matches && window.Lenis) {
    lenis = new Lenis({ lerp: .11, wheelMultiplier: 1 });
    lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
  }
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href'); if (a.target || id.length < 2) return; const el = $(id); if (!el) return;
    e.preventDefault(); const y = id === '#inicio' ? 0 : (id === '#inscricao' && innerWidth < 900 ? $('.ficha') : el).getBoundingClientRect().top + scrollY;
    /* saltos longos não atropelam as cenas fixadas: vai direto */
    if (lenis) lenis.scrollTo(y, { immediate: Math.abs(y - scrollY) > innerHeight * 2.5, duration: 1.1, force: true }); else scrollTo({ top: y, behavior: Math.abs(y - scrollY) > innerHeight * 2.5 ? 'instant' : 'smooth' });
    if (id === '#inscricao') setTimeout(() => $('#ficha .ativa legend')?.focus({ preventScroll: true }), 300);
  }));

  /* ---------- abertura e entrada do herói ---------- */
  const entrada = () => gsap.timeline({ paused: true })
    .from('.heroi .letras i', { yPercent: i => i % 2 ? 130 : -130, clipPath: 'inset(0 0 100% 0)', duration: 1.05, ease: 'expo.out', stagger: { each: .045, from: 'center' } }, 0)
    .from('.heroi-atleta', { yPercent: 75, xPercent: 24, rotation: 11, duration: 1.15, ease: 'expo.out' }, .12)
    .from('.heroi .tinta', { scale: 0, rotation: -70, duration: .8, ease: 'expo.out', stagger: .08 }, .42)
    .from('.heroi-bola', { x: () => innerWidth * .9, y: () => innerHeight * .5, rotation: 540, scale: 2.4, duration: 1.1, ease: 'power3.out' }, .3)
    .from('.largo', { clipPath: 'inset(0 100% 0 0)', duration: .8, ease: 'expo.inOut', stagger: .1 }, .55)
    .from('.heroi .linhas path', { drawSVG: '0%', duration: 1.4, ease: 'power2.inOut' }, .3)
    .from('.heroi-texto>*', { clipPath: 'inset(0 0 100% 0)', y: 34, duration: .8, stagger: .1 }, .85)
    .from('.topo', { yPercent: -130, duration: .7, clearProps: 'transform' }, .8);
  const ab = $('.abertura'), chegou = entrada();
  let visto = false; try { visto = sessionStorage.getItem('renascer-abertura'); sessionStorage.setItem('renascer-abertura', '1'); } catch { }
  if (visto || scrollY > 50 || location.hash.length > 1) { ab.classList.add('fim'); chegou.play(); }
  else {
    const t = gsap.timeline({ onComplete: () => ab.classList.add('fim') });
    t.from('.abertura .anel-t', { drawSVG: '50% 50%', duration: .8, ease: 'power3.inOut' }, 0)
      .from('.abertura .anel-o', { drawSVG: '0%', duration: .95, ease: 'power3.inOut' }, .05)
      .from('.abertura-leao', { clipPath: 'inset(100% 0 0 0)', y: 260, duration: .8, ease: 'expo.out' }, .3)
      .from('.abertura-bola', { x: '-110vw', y: '-40vh', rotation: -720, duration: .85, ease: 'power2.in' }, .35)
      .fromTo('.abertura-marca', { x: 0 }, { keyframes: { x: [0, 26, -10, 0], rotation: [0, 2.5, -1, 0] }, duration: .45 }, 1.2)
      .to('.abertura-faixa', { clipPath: 'polygon(0 -10%,100% -30%,100% 130%,0 110%)', duration: .55, ease: 'power3.in' }, 1.6)
      .set('.abertura', { background: 'transparent' }).set('.abertura-marca', { autoAlpha: 0 })
      .add(() => chegou.play(), '-=.02')
      .to('.abertura-faixa', { clipPath: 'polygon(0 -10%,100% -30%,100% -30%,0 -10%)', duration: .75, ease: 'power3.inOut' });
    const pula = () => t.timeScale(3.5); addEventListener('wheel', pula, { once: true, passive: true }); addEventListener('touchstart', pula, { once: true, passive: true }); addEventListener('keydown', pula, { once: true });
  }

  /* ---------- cenas ---------- */
  mm.add({ grande: '(min-width:900px)', pequeno: '(max-width:899px)' }, ctx => {
    const { grande } = ctx.conditions;

    /* herói: a bola volta, cresce e vira a tela turquesa */
    gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '.heroi', start: 'top top', end: grande ? '+=130%' : '+=90%', pin: '.heroi .palco', scrub: .6 } })
      .to($$('.heroi .monumento').map(m => [...m.querySelectorAll('i')]).flat(), { y: i => [-.5, .34, -.2, .55, -.42, .26, -.6, .4][i % 8] * innerHeight * (grande ? .62 : .3), ease: 'power1.in', duration: 1 }, 0)
      .to('.heroi-atleta', { y: () => -innerHeight * .24, x: () => -innerWidth * .05, scale: 1.16, rotation: -7, duration: 1 }, 0)
      .to('.heroi .t1,.heroi .t2', { scale: 1.5, duration: 1 }, 0).to('.heroi .t3,.heroi .t4', { yPercent: -60, duration: 1 }, 0)
      .to('.largo.l1', { x: () => -innerWidth * .4, duration: .8 }, 0).to('.largo.l2', { x: () => innerWidth * .5, duration: .8 }, 0)
      .to('.heroi-texto', { clipPath: 'inset(0 0 100% 0)', y: -60, duration: .35 }, 0)
      .to('.heroi-bola', { x: () => { const b = $('.heroi-bola'); return innerWidth / 2 - b.offsetLeft - b.offsetWidth / 2; }, y: () => { const b = $('.heroi-bola'); return innerHeight / 2 - b.offsetTop - b.offsetHeight / 2; }, rotation: 320, scale: 3.6, ease: 'power2.in', duration: .82 }, .06)
      .to('.cortina', { scale: () => Math.hypot(innerWidth, innerHeight) / 18, ease: 'power2.in', duration: .34 }, .68);

    /* manifesto: tipografia cinética, atleta atravessa entre as palavras */
    gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '.manifesto', start: 'top top', end: grande ? '+=200%' : '+=150%', pin: '.manifesto .palco', scrub: .6 } })
      .fromTo('.k1', { x: () => innerWidth * .9 }, { x: 0, duration: .24, ease: 'power2.out' }, 0)
      /* a frase obedece ao que diz: cai */
      .fromTo('.k1', { y: 0, rotation: 0, transformOrigin: '0 100%' }, { rotation: 12, duration: .08, ease: 'power2.in' }, .3)
      .to('.k1', { y: () => innerHeight * 1.3, rotation: 38, duration: .2, ease: 'power2.in' }, .37)
      .fromTo('.p1', { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: .26, ease: 'power1.inOut' }, .5)
      .fromTo('.manifesto-atleta', { y: () => innerHeight * 1.25, rotation: 16 }, { y: 0, rotation: 0, duration: .36, ease: 'power3.out' }, .46)
      .fromTo('.k2', { x: () => -innerWidth * 1.1 }, { x: 0, duration: .26, ease: 'power3.out' }, .48)
      .fromTo('.k3', { x: () => innerWidth * 1.2 }, { x: 0, duration: .3, ease: 'power3.out' }, .56)
      .from('.m1', { scale: 0, rotation: 80, duration: .2, ease: 'power3.out' }, .62)
      .fromTo('.manifesto-texto', { clipPath: 'inset(100% 0 0 0)', y: 40 }, { clipPath: 'inset(0% 0 0 0)', y: 0, duration: .14 }, .78)
      .to('.manifesto-atleta', { y: () => -innerHeight * .07, scale: 1.05, duration: .3 }, .9);

    /* leão: contorno, preenchimento, bola encaixa e completa a marca */
    gsap.fromTo('.fera', { clipPath: 'polygon(0 14%,100% 0%,100% 100%,0 100%)' }, { clipPath: 'polygon(0 0%,100% 0%,100% 100%,0 100%)', ease: 'none', scrollTrigger: { trigger: '.fera', start: 'top bottom', end: 'top top', scrub: true } });
    const fr = $$('.frase'), T = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '.fera', start: 'top top', end: grande ? '+=300%' : '+=230%', pin: '.fera .palco', scrub: .6 } });
    T.fromTo('.leao-traco', { drawSVG: '0%' }, { drawSVG: '100%', duration: .5, ease: 'power1.inOut' }, 0)
      .fromTo('.enche', { attr: { y: 1960 } }, { attr: { y: -20 }, duration: .6, ease: 'power1.inOut' }, .42)
      .fromTo('.fera-marca', { rotation: -8, scale: .86 }, { rotation: 0, scale: 1, duration: 1 }, 0)
      .fromTo('.fera-bola', { x: () => -innerWidth * 1.1, y: () => -innerHeight * .3, rotation: -900 }, { x: 0, y: 0, rotation: 0, duration: .55, ease: 'power2.in' }, .95)
      .fromTo('.fera .anel-t', { drawSVG: '37% 37%' }, { drawSVG: '-13% 87%', duration: .4 }, 1.5)
      .fromTo('.fera .anel-o', { drawSVG: '87% 87%' }, { drawSVG: '37% 137%', duration: .45 }, 1.55)
      .fromTo('.fera .rede', { yPercent: -8 }, { yPercent: 8, duration: 2.4 }, 0);
    fr.forEach((f, i) => {
      const h = f.querySelector('h2'), p = f.querySelector('p'), t0 = .1 + i * .72;
      T.fromTo(h, { clipPath: 'inset(100% -20% 0% 0)', y: 90 }, { clipPath: 'inset(0% -20% 0% 0)', y: 0, duration: .2, ease: 'power3.out' }, t0)
        .fromTo(p, { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: .2 }, t0 + .08);
      if (i < 2) T.to(h, { clipPath: 'inset(0% -20% 100% 0)', y: -90, duration: .18, ease: 'power2.in' }, t0 + .54).to(p, { clipPath: 'inset(0 0 0 100%)', duration: .14 }, t0 + .54);
    });
    T.to('.fera-marca', { scale: grande ? 1.12 : 1.08, duration: .4, ease: 'power1.in' }, 2.15);

    /* jogada */
    if (grande) {
      const tr = $('.trilho'), W = () => tr.scrollWidth - innerWidth;
      /* trajetória da bola por cima de todos os quadros */
      const tracar = () => {
        const h = tr.offsetHeight, q = $$('.quadro'), o = i => q[i].offsetLeft, w = i => q[i].offsetWidth;
        const p = [[o(0) + w(0) * .62, h * .78], [o(1) + w(1) * .55, h * .14], [o(2) + w(2) * .72, h * .4], [o(3) + w(3) * .45, h * .1], [o(4) + w(4) * .3, h * .12], [o(5) + w(5) * .74, h * .62]];
        let d = `M${p[0]}`; for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], m = (a[0] + b[0]) / 2, t = Math.min(a[1], b[1]) - h * .22; d += `C${m - (b[0] - a[0]) * .2} ${Math.max(-h * .05, t)} ${m + (b[0] - a[0]) * .2} ${Math.max(-h * .05, t)} ${b}`; }
        $$('.voo path').forEach(e => e.setAttribute('d', d)); };
      tracar(); ScrollTrigger.addEventListener('refreshInit', tracar);
      const J = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '.jogada', start: 'top top', end: () => '+=' + W() * 1.05, pin: true, scrub: .5, invalidateOnRefresh: true } });
      const anda = gsap.to(tr, { x: () => -W(), ease: 'none', duration: 1 });
      J.add(anda, 0).to('.voo-bola', { motionPath: { path: '.voo-base', align: '.voo-base', alignOrigin: [.5, .5] }, rotation: 1900, duration: 1, immediateRender: true }, 0);
      $$('.quadro:not(.intro)').forEach(q => {
        const foto = $('.foto', q), g = { trigger: q, containerAnimation: anda, scrub: true };
        if (foto) {
          const cheio = getComputedStyle(foto).clipPath;
          gsap.fromTo(foto, { clipPath: 'polygon(100% 30%,100% 30%,100% 70%,100% 70%)' }, { clipPath: cheio, ease: 'power2.out', scrollTrigger: { ...g, start: 'left 92%', end: 'left 34%' } });
          if ($('img', foto)) gsap.fromTo($('img', foto), { scale: 1.35, xPercent: 9 }, { scale: 1.06, xPercent: -5, ease: 'none', scrollTrigger: { ...g, start: 'left right', end: 'right left' } });
        }
        const s = $('.sai', q); if (s) gsap.fromTo(s, { x: innerWidth * .2 }, { x: -innerWidth * .06, ease: 'none', scrollTrigger: { ...g, start: 'left right', end: 'right left' } });
        const h = $('h3', q); if (h) gsap.fromTo(h, { x: innerWidth * .34 }, { x: -innerWidth * .1, ease: 'none', scrollTrigger: { ...g, start: 'left right', end: 'right left' } });
        const t = $('.tinta', q); if (t) gsap.fromTo(t, { scale: .2, rotation: -50 }, { scale: 1.1, rotation: 12, ease: 'none', scrollTrigger: { ...g, start: 'left 90%', end: 'left 10%' } });
      });
      gsap.from('.grito', { yPercent: 120, rotation: 12, ease: 'power3.out', scrollTrigger: { trigger: '.fim', containerAnimation: anda, start: 'left 70%', end: 'left 20%', scrub: true } });
      var limpar = () => ScrollTrigger.removeEventListener('refreshInit', tracar);
    } else {
      gsap.from('.intro h2', { clipPath: 'inset(0 100% 0 0)', duration: .9, ease: 'expo.inOut', scrollTrigger: { trigger: '.intro', start: 'top 70%' } });
      $$('.quadro .foto').forEach(f => { const c = getComputedStyle(f).clipPath; gsap.fromTo(f, { clipPath: 'polygon(100% 30%,100% 30%,100% 70%,100% 70%)' }, { clipPath: c, duration: .9, ease: 'expo.out', scrollTrigger: { trigger: f, scroller: janela, horizontal: true, start: 'left 88%', toggleActions: 'play none none none' } }); });
    }

    /* fita reage à velocidade da rolagem */
    const fita = gsap.to('.fita-corre', { xPercent: -50, duration: 34, ease: 'none', repeat: -1 });
    ScrollTrigger.create({ trigger: '.fita', start: 'top bottom', end: 'bottom top', onToggle: s => s.isActive ? fita.play() : fita.pause(), onUpdate: s => { gsap.to(fita, { timeScale: (s.direction || 1) * (1 + Math.min(6, Math.abs(s.getVelocity()) / 350)), duration: .3, overwrite: true }); gsap.to(fita, { timeScale: s.direction || 1, delay: .35, duration: .8 }); } });

    /* posições */
    gsap.from('.posicoes h2', { clipPath: 'inset(0 0 100% 0)', y: 120, ease: 'power2.out', scrollTrigger: { trigger: '.posicoes', start: 'top 80%', end: 'top 25%', scrub: .5 } });
    gsap.fromTo('.posicoes-atleta img', { yPercent: grande ? 26 : 12 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.posicoes', start: 'top bottom', end: grande ? 'bottom bottom' : 'top 20%', scrub: .5 } });
    gsap.from('.quadra', { rotationX: grande ? 78 : 50, scale: .8, ease: 'power1.out', scrollTrigger: { trigger: '.quadra-3d', start: 'top 95%', end: 'top 40%', scrub: .5 } });
    gsap.from('.quadra svg>*', { drawSVG: '0%', fillOpacity: 0, duration: 1.2, ease: 'power2.inOut', stagger: .12, scrollTrigger: { trigger: '.quadra-3d', start: 'top 65%' } });
    gsap.from('.ponto', { scale: 0, duration: .5, ease: 'back.out(2)', stagger: .07, delay: .5, scrollTrigger: { trigger: '.quadra-3d', start: 'top 65%' } });

    /* inscrição: a campanha recua e o formulário assume */
    gsap.from('.sua-vez span', { xPercent: i => i ? 60 : -60, clipPath: 'inset(0 0 100% 0)', ease: 'power3.out', scrollTrigger: { trigger: '.inscricao', start: 'top 85%', end: 'top 15%', scrub: .5 } });
    gsap.from('.toque', { yPercent: 45, ease: 'power2.out', scrollTrigger: { trigger: '.inscricao', start: 'top 90%', end: 'top 10%', scrub: .5 } });
    gsap.from('.inscricao-arte .tinta', { scale: 0, rotation: -40, ease: 'power2.out', scrollTrigger: { trigger: '.inscricao', start: 'top 80%', end: 'top 20%', scrub: .5 } });

    /* rodapé */
    gsap.from('.rodape-letras i', { yPercent: i => 60 + (i % 3) * 45, ease: 'power2.out', stagger: .04, scrollTrigger: { trigger: '.rodape', start: 'top 95%', end: grande ? 'bottom bottom' : 'top 40%', scrub: .5 } });
    return () => limpar?.();
  });

  /* a bola da campanha sobe a cada etapa da ficha */
  const bolaArte = $('.arte-bola');
  gsap.to(bolaArte, { rotation: 360, duration: 16, ease: 'none', repeat: -1 });
  document.addEventListener('ficha:etapa', e => gsap.fromTo('.toque', { y: 0 }, { keyframes: { y: [0, 22, -8, 0] }, duration: .8 }) && gsap.timeline()
    .to(bolaArte, { y: innerWidth < 900 ? 18 : 46, duration: .22, ease: 'power2.in', overwrite: 'auto' }).to(bolaArte, { y: -[0, 6, 12, 18, 30][e.detail], duration: .9, ease: 'power3.out' }));

  /* cor do menu conforme o fundo, some ao preencher */
  const topo = $('.topo');
  ScrollTrigger.create({ trigger: '.fera', start: 'top 60px', end: 'bottom 60px', toggleClass: { targets: '.topo', className: 'claro' }, onToggle: s => topo.style.setProperty('--cor-topo', s.isActive ? '#fff' : '') });
  ScrollTrigger.create({ trigger: '.jogada', start: 'top 60px', endTrigger: '.posicoes', end: 'top 60px', toggleClass: { targets: '.topo', className: 'galeria' } });
  ScrollTrigger.create({ trigger: '.posicoes', start: 'top 60px', end: 'bottom 60px', toggleClass: { targets: '.topo', className: 'sobre-ouro' } });
  ScrollTrigger.create({ start: () => innerHeight * .5, end: 'max', toggleClass: { targets: '.topo', className: 'andou' } });
  ScrollTrigger.create({ trigger: '.inscricao', start: 'top 80px', endTrigger: 'body', end: 'bottom top', onToggle: s => topo.classList.toggle('some', s.isActive) });

  /* parallax de ponteiro e botões magnéticos, só com mouse */
  if (matchMedia('(hover:hover) and (pointer:fine)').matches) {
    const cam = [['.heroi-atleta img', 16], ['.heroi .atras .letras', -12], ['.heroi .frente .letras', -20], ['.heroi-bola img', 34]].map(([s, f]) => [gsap.quickTo(s, 'x', { duration: .9 }), gsap.quickTo(s, 'y', { duration: .9 }), f]);
    $('.heroi').addEventListener('pointermove', e => { const x = e.clientX / innerWidth - .5, y = e.clientY / innerHeight - .5; cam.forEach(([a, b, f]) => { a(-x * f * 2); b(-y * f * 1.4); }); });
    $$('.ima').forEach(b => {
      const s = $('span', b), bx = gsap.quickTo(b, 'x', { duration: .5 }), by = gsap.quickTo(b, 'y', { duration: .5 }), sx = gsap.quickTo(s, 'x', { duration: .7 }), sy = gsap.quickTo(s, 'y', { duration: .7 });
      b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2; bx(x * .22); by(y * .32); sx(x * .1); sy(y * .14); });
      b.addEventListener('pointerleave', () => { [bx, by, sx, sy].forEach(f => f(0)); });
    });
  }
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
  addEventListener('load', () => ScrollTrigger.refresh());
})();
