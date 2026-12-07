document.addEventListener('DOMContentLoaded', () => {
  const projects = [
    {id:'i9nx8I50YjQ', label:'Project 1', style:'HIGH VELOCITY CUTS', title:'Dynamic Sound & Retention Continuity', text:'Fast, clean hooks, layered spatial audio and precise tracking, built to grab attention in the first second.'},
    {id:'iRNnXom2dEk', label:'Project 2', style:'KINETIC KNOWLEDGE', title:'Synchronized Typography & Visual Flow', text:'Clear on-screen text, balanced color and smooth pacing that make complex ideas easy to follow.'},
    {id:'8ReWsQ3RAvM', label:'Project 3', style:'PREMIUM CINEMA', title:'Cinematic Micro-Narrative Editing', text:'Rich pacing and cinematic color that give short vertical content real authority.'}
  ];
  const player = document.getElementById('player'), selector = document.getElementById('selector'),
        meta = document.getElementById('meta'), count = document.getElementById('count');
  let current = 0;

  projects.forEach((p, i) => {
    const b = document.createElement('button');
    b.textContent = p.label; b.setAttribute('role', 'tab');
    b.addEventListener('click', () => show(i));
    selector.appendChild(b);
  });

  function show(i) {
    current = (i + projects.length) % projects.length;
    const p = projects[current];
    // Lightweight poster; the video only loads when tapped (faster site)
    player.innerHTML = `<div class="poster" style="background-image:url(https://i.ytimg.com/vi/${p.id}/hqdefault.jpg)" tabindex="0" role="button" aria-label="Play ${p.label}"><span class="play"></span></div>`;
    const poster = player.firstChild;
    const play = () => { player.innerHTML = `<iframe src="https://www.youtube.com/embed/${p.id}?autoplay=1&modestbranding=1&rel=0&playsinline=1" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen title="${p.label}"></iframe>`; };
    poster.addEventListener('click', play);
    poster.addEventListener('keydown', e => { if (e.key === 'Enter') play(); });
    meta.style.opacity = 0;
    setTimeout(() => {
      meta.innerHTML = `<span class="style">${p.style}</span><h3>${p.title}</h3><p>${p.text}</p>`;
      meta.style.opacity = 1;
    }, 150);
    [...selector.children].forEach((b, k) => b.classList.toggle('active', k === current));
    count.textContent = `${current + 1} / ${projects.length}`;
  }
  document.getElementById('prev').onclick = () => show(current - 1);
  document.getElementById('next').onclick = () => show(current + 1);
  show(0);

  // Typing effect
  const el = document.getElementById('typed');
  const words = ['scroll past', 'skip', 'forget'];
  let w = 0, c = 0, del = false;
  (function type() {
    const word = words[w];
    el.textContent = word.substring(0, del ? c-- : c++);
    if (!del && c > word.length) { del = true; return setTimeout(type, 1800); }
    if (del && c < 0) { del = false; c = 0; w = (w + 1) % words.length; return setTimeout(type, 300); }
    setTimeout(type, del ? 30 : 70);
  })();

  // Contact form opens the visitor's email app, prefilled
  const form = document.getElementById('contactForm'), toast = document.getElementById('toast');
  form.addEventListener('submit', e => {
    e.preventDefault();
    const n = name.value, m = message.value;
    window.location.href = `mailto:emmaabusinesss@gmail.com?subject=${encodeURIComponent('Video project from ' + n)}&body=${encodeURIComponent(m + '\n\nFrom: ' + n + ' (' + email.value + ')')}`;
    toast.classList.add('active'); setTimeout(() => toast.classList.remove('active'), 3500); form.reset();
  });
});
