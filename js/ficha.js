/* Ficha de inscrição: etapas, validação, resumo e mensagem do WhatsApp.
   Nada é gravado nem enviado a servidor. */
(() => {
  const cfg = window.RENASCER || {};
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const form = $('#ficha'), etapas = $$('.etapa', form), passos = $$('.passos button');
  const voltar = $('.voltar', form), avancar = $('.avancar', form), enviar = $('.enviar', form), pronto = $('.pronto');
  const calmo = matchMedia('(prefers-reduced-motion:reduce)').matches || !window.gsap;
  let atual = 0, alcancado = 0, ocupado = false;

  const val = id => ($('#' + id).value || '').trim().replace(/\s+/g, ' ');
  const marcados = n => $$(`[name="${n}"]:checked`, form).map(e => e.value);
  const digitos = s => s.replace(/\D/g, '');

  /* máscaras */
  const mascaraData = v => { const d = digitos(v).slice(0, 8); return [d.slice(0, 2), d.slice(2, 4), d.slice(4)].filter(Boolean).join('/'); };
  const mascaraTel = v => {
    let d = digitos(v); if (d.length > 11 && d.startsWith('55')) d = d.slice(2); d = d.slice(0, 11);
    if (d.length < 3) return d.length ? '(' + d : '';
    const corte = d.length > 10 ? 7 : 6;
    return `(${d.slice(0, 2)}) ${d.slice(2, corte)}${d.length > corte ? '-' + d.slice(corte) : ''}`;
  };
  const aplicar = (id, f) => $('#' + id).addEventListener('input', e => {
    const el = e.target, fim = el.selectionStart === el.value.length, n = f(el.value);
    if (fim || n.length !== el.value.length) el.value = n;
  });
  aplicar('nascimento', mascaraData); aplicar('whatsapp', mascaraTel); aplicar('resptel', mascaraTel);
  aplicar('altura', v => digitos(v).slice(0, 3));

  const idade = () => {
    const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(val('nascimento')); if (!m) return null;
    const [d, me, a] = [+m[1], +m[2], +m[3]], n = new Date(a, me - 1, d), h = new Date();
    if (n.getDate() !== d || n.getMonth() !== me - 1 || n > h) return null;
    let i = h.getFullYear() - a; if (h.getMonth() < me - 1 || (h.getMonth() === me - 1 && h.getDate() < d)) i--;
    return i;
  };
  const menor = () => { const i = idade(); return i !== null && i < (cfg.maioridade || 18); };
  const telOk = v => { const d = digitos(v); return /^[1-9]{2}(9\d{8}|[2-5]\d{7})$/.test(d); };

  /* cada regra devolve a mensagem de erro, ou vazio */
  const regras = {
    nome: () => val('nome').split(' ').filter(p => p.length > 1).length < 2 ? 'Escreva nome e sobrenome.' : '',
    nascimento: () => { const i = idade(); return i === null ? 'Use uma data válida, no formato dd/mm/aaaa.' : i < 4 || i > 100 ? 'Confira o ano de nascimento.' : ''; },
    cidade: () => val('cidade').length < 3 ? 'Informe sua cidade e seu bairro.' : '',
    whatsapp: () => telOk(val('whatsapp')) ? '' : 'Informe um telefone com DDD, como (11) 90000-0000.',
    email: () => val('email') && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val('email')) ? 'Confira o e-mail: falta algo no endereço.' : '',
    respnome: () => menor() && val('respnome').split(' ').filter(p => p.length > 1).length < 2 ? 'Escreva o nome completo do responsável.' : '',
    resptel: () => menor() && !telOk(val('resptel')) ? 'Informe o telefone do responsável com DDD.' : '',
    altura: () => { const a = val('altura'); return a && (+a < 90 || +a > 230) ? 'Informe a altura em centímetros, como 175.' : ''; }
  };
  const grupos = { equipe: 'Escolha uma opção.', posicao: 'Escolha uma posição ou marque “Ainda não sei”.', experiencia: 'Conte há quanto tempo você joga.', dias: 'Marque pelo menos um dia.', periodo: 'Marque pelo menos um período.', aceite: 'Marque a confirmação para liberar o envio.' };

  const mostrar = (id, msg) => {
    const p = $('#' + id + '-erro'), c = p.closest('.campo'), i = $('#' + id);
    p.textContent = msg; c.classList.toggle('ruim', !!msg);
    if (i && i.matches('input:not([type=checkbox])')) { i.setAttribute('aria-invalid', !!msg); c.classList.toggle('ok', !msg && !!i.value); }
    return !msg;
  };
  const checar = id => regras[id] ? mostrar(id, regras[id]()) : mostrar(id, marcados(id).length ? '' : grupos[id]);
  const daEtapa = n => [
    ['nome', 'nascimento', 'cidade', 'equipe'], ['whatsapp', 'email', 'respnome', 'resptel'],
    ['posicao', 'experiencia', 'dias', 'periodo', 'altura'], ['aceite']][n];
  const validar = n => {
    const ruins = daEtapa(n).filter(id => !checar(id));
    if (ruins.length) {
      const c = $('#' + ruins[0] + '-erro').closest('.campo'), alvo = $('#' + ruins[0]) || $('input', c);
      alvo.focus({ preventScroll: true }); c.scrollIntoView({ block: 'center', behavior: calmo ? 'auto' : 'smooth' });
      if (!calmo) gsap.fromTo(c, { x: -9 }, { x: 0, duration: .55, ease: 'elastic.out(1.2,.28)' });
    }
    return !ruins.length;
  };
  Object.keys(regras).forEach(id => {
    $('#' + id).addEventListener('blur', () => val(id) && checar(id));
    $('#' + id).addEventListener('input', () => $('#' + id).closest('.campo').classList.contains('ruim') && checar(id));
  });
  form.addEventListener('change', e => { if (grupos[e.target.name]) mostrar(e.target.name, marcados(e.target.name).length || e.target.name !== 'aceite' ? '' : ''); if (atual === 3) montarLink(); });

  const dados = () => [
    ['Nome', val('nome')], ['Nascimento', `${val('nascimento')} (${idade()} anos)`], ['Cidade e bairro', val('cidade')], ['Equipe', marcados('equipe')[0]],
    ['WhatsApp', val('whatsapp')], ['Instagram', val('instagram') && '@' + val('instagram').replace(/^@+/, '')], ['E-mail', val('email')],
    ['Responsável', menor() && val('respnome')], ['WhatsApp do responsável', menor() && val('resptel')],
    ['Posição', marcados('posicao')[0]], ['Experiência', marcados('experiencia')[0]], ['Dias', marcados('dias').join(', ')], ['Período', marcados('periodo').join(', ')],
    ['Altura', val('altura') && val('altura') + ' cm'], ['Lesão, alergia ou restrição', val('saude')], ['Por que quer jogar', val('motivo')]
  ].filter(([, v]) => v);
  const mensagem = () => `*${cfg.tituloDaMensagem || 'NOVA INSCRIÇÃO'}*\n\n` + dados().map(([k, v]) => `*${k}:* ${v}`).join('\n');
  const numero = digitos(cfg.whatsapp || '');
  const montarLink = () => {
    const url = `https://wa.me/${numero}?text=${encodeURIComponent(mensagem())}`;
    enviar.href = url; $('.reabrir').href = url; return url;
  };
  const resumo = () => {
    const dl = $('.resumo'); dl.replaceChildren(...dados().map(([k, v]) => {
      const d = document.createElement('div'), t = document.createElement('dt'), x = document.createElement('dd');
      t.textContent = k; x.textContent = v; d.append(t, x); return d;
    }));
  };

  const pintar = n => {
    passos.forEach((b, i) => { b.toggleAttribute('aria-current', i === n); if (i === n) b.setAttribute('aria-current', 'step'); b.disabled = i > alcancado; });
    voltar.hidden = n === 0; avancar.hidden = n === 3; enviar.hidden = n !== 3;
    $('.responsavel').hidden = !menor();
    if (n === 3) { resumo(); montarLink(); }
    const f = [.03, .28, .53, .97][n], barra = $('.linha-passos i'), bola = $('.linha-passos img');
    if (calmo) { barra.style.transform = `scaleX(${f})`; bola.style.left = f * 100 + '%'; }
    else {
      gsap.to(barra, { scaleX: f, duration: .9, ease: 'power3.inOut' });
      gsap.to(bola, { left: f * 100 + '%', rotation: '+=360', duration: .9, ease: 'power3.inOut' });
      gsap.timeline().to(bola, { y: -34, duration: .45, ease: 'power2.out' }).to(bola, { y: 0, duration: .45, ease: 'bounce.out' });
    }
    document.dispatchEvent(new CustomEvent('ficha:etapa', { detail: n }));
  };
  const trocar = (n, foco = true) => {
    if (n === atual || ocupado) return;
    const de = etapas[atual], para = etapas[n], dir = n > atual ? 1 : -1;
    atual = n; alcancado = Math.max(alcancado, n);
    const chegar = () => {
      de.classList.remove('ativa'); para.classList.add('ativa'); pintar(n);
      const topo = $('.ficha h2').getBoundingClientRect().top;
      if (foco && (topo < -40 || topo > innerHeight * .6)) scrollTo({ top: scrollY + topo - 90, behavior: calmo ? 'auto' : 'smooth' });
      if (foco) $('legend', para).focus({ preventScroll: true });
    };
    if (calmo) { chegar(); window.ScrollTrigger?.refresh(); return; }
    ocupado = true;
    /* a etapa sai cortada em diagonal, a próxima entra pelo mesmo corte */
    const fora = dir > 0 ? 'polygon(0% 0%,0% 0%,-20% 100%,-20% 100%)' : 'polygon(120% 0%,120% 0%,100% 100%,100% 100%)';
    const dentro = dir > 0 ? 'polygon(120% 0%,120% 0%,100% 100%,100% 100%)' : 'polygon(0% 0%,0% 0%,-20% 100%,-20% 100%)';
    const cheio = 'polygon(-2% -2%,120% -2%,102% 102%,-20% 102%)';
    gsap.timeline({ onComplete: () => { ocupado = false; gsap.set([de, para], { clearProps: 'all' }); window.ScrollTrigger?.refresh(); } })
      .fromTo(de, { clipPath: cheio, x: 0 }, { clipPath: fora, x: -70 * dir, duration: .42, ease: 'power3.in' })
      .add(chegar)
      .fromTo(para, { clipPath: dentro, x: 90 * dir }, { clipPath: cheio, x: 0, duration: .7, ease: 'power4.out' });
  };

  form.addEventListener('submit', e => { e.preventDefault(); if (atual < 3 && validar(atual)) trocar(atual + 1); });
  voltar.addEventListener('click', () => trocar(atual - 1));
  passos.forEach((b, i) => b.addEventListener('click', () => { if (i < atual) trocar(i); else { for (let k = atual; k < i; k++) if (!validar(k)) return; trocar(i); } }));

  enviar.addEventListener('click', e => {
    if (!validar(3)) { e.preventDefault(); return; }
    /* revalida tudo: a pessoa pode ter voltado e alterado algo */
    for (let k = 0; k < 3; k++) if (daEtapa(k).some(id => !checar(id))) { e.preventDefault(); trocar(k); setTimeout(() => validar(k), calmo ? 0 : 1200); return; }
    montarLink();
    setTimeout(confirmar, 250);
  });
  const confirmar = () => {
    form.hidden = true; $('.passos').hidden = true; $('.linha-passos').hidden = true; $('.ficha h2').hidden = true;
    pronto.hidden = false; $('.sem-numero').hidden = !!numero; pronto.focus({ preventScroll: true });
    pronto.scrollIntoView({ block: 'center' }); window.ScrollTrigger?.refresh();
    document.dispatchEvent(new CustomEvent('ficha:etapa', { detail: 4 }));
    if (calmo) return;
    gsap.timeline()
      .from('.selo circle', { drawSVG: '0%', duration: .7, ease: 'power2.inOut' })
      .from('.selo-logo', { scale: 2.6, rotation: -24, autoAlpha: 0, duration: .5, ease: 'power4.in' }, .25)
      .from('.selo-tinta', { scale: 0, rotation: -60, duration: .6, ease: 'expo.out' }, .75)
      .fromTo('.selo', { scale: .92 }, { scale: 1, duration: .9, ease: 'elastic.out(1,.35)' }, .75)
      .from('.pronto h3', { clipPath: 'inset(0 100% 0 0)', duration: .7, ease: 'power4.inOut' }, .8);
  };
  $('.copiar').addEventListener('click', async () => {
    const st = $('.copiado');
    try { await navigator.clipboard.writeText(mensagem()); st.textContent = 'Ficha copiada.'; }
    catch { st.textContent = 'Não foi possível copiar neste navegador. Use “Abrir WhatsApp de novo”.'; }
  });
  const reiniciar = () => {
    form.reset(); $$('.campo', form).forEach(c => c.classList.remove('ok', 'ruim')); $$('.erro', form).forEach(p => p.textContent = '');
    pronto.hidden = true; [form, $('.passos'), $('.linha-passos'), $('.ficha h2')].forEach(e => e.hidden = false); $('.copiado').textContent = '';
    etapas.forEach((e, i) => e.classList.toggle('ativa', i === 0)); atual = alcancado = 0; pintar(0); $('.ficha').scrollIntoView(); $('#nome').focus();
    window.ScrollTrigger?.refresh();
  };
  $('.nova').addEventListener('click', reiniciar);

  /* escolha vinda da quadra */
  window.escolherPosicao = k => { const r = $('#pos-' + k); if (r) { r.checked = true; mostrar('posicao', ''); } };

  /* mantém o que foi digitado se a página for atualizada enquanto está aberta */
  const estado = () => ({ atual, alcancado, campos: $$('input,textarea', form).filter(e => e.id).map(e => [e.id, /radio|checkbox/.test(e.type) ? e.checked : e.value]) });
  const hot = window.claude?.hot;
  hot?.snapshot?.(estado);
  const iniciar = d => {
    if (d?.campos) {
      d.campos.forEach(([i, v]) => { const e = document.getElementById(i); if (e) typeof v === 'boolean' ? e.checked = v : e.value = v; });
      atual = d.atual || 0; alcancado = d.alcancado || 0; etapas.forEach((e, i) => e.classList.toggle('ativa', i === atual));
    }
    pintar(atual);
  };
  hot?.ready ? hot.ready(iniciar) : iniciar(hot?.data);
})();
