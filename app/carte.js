// Map du joueur : le chemin parcouru, ce qu'on a entrevu, et du brouillard pour le reste.
const GLYPHES = {
  combat: 'M-8-8 6 6M8-8-6 6M2 8 8 2M-2 8-8 2', bonus: 'M-7 0H7M0-7V7', malus: 'M-7 0H7', mort: 'M-7-7 7 7M7-7-7 7',
  depart: 'M-4-7 6 0-4 7Z', arrivee: 'M-5 9V-8L7-4-5 1',
};

export function dessinerCarte(map, N, univers, etat, connus, W) {
  const H = 62, haut = 34, r = 18, total = Math.max(...map.noeuds.map(n => n.pos.rang));
  const y = n => haut + (n.pos.rang - 1) * H + r, x = n => 40 + n.pos.col * (W - 80) / 4;
  const passes = new Set(etat.trace), visites = [...new Set(etat.trace.map(id => N[id].chapitre))];
  const chap = Object.fromEntries(map.chapitres.map(c => [c.id, c]));

  // Bandes : la voie suivie à chaque chapitre, sinon du brouillard
  const etages = ['P', 1, 2, 3, 4, 'F'].map(k => {
    const id = visites.find(v => k === 'P' || k === 'F' ? v === k : v[1] === String(k));
    return { k, id, debut: chap[id ?? (typeof k === 'number' ? 'A' + k : k)].debut };
  });
  let fond = '', liens = '', noeuds = '';
  etages.forEach((e, i) => {
    const y0 = i ? haut + (e.debut - 1) * H - 14 : 0, y1 = i < 5 ? haut + (etages[i + 1].debut - 1) * H - 14 : haut + total * H + 20;
    const voie = e.id && chap[e.id].voie;
    fond += `<rect y="${y0}" width="${W}" height="${y1 - y0}" fill="var(--fond${voie || 'N'})"/>`;
    if (i) fond += `<path d="M0 ${y0}H${W}" stroke="var(--page)" stroke-width="3"/>`;
    const nom = voie ? `${univers.voies[voie].nom}, chapitre ${e.k}` : e.k === 'P' ? 'Prologue' : e.k === 'F' ? 'Final' : `Chapitre ${e.k}`;
    fond += `<g class="${e.id ? '' : 'flou'}"><text x="12" y="${y0 + 26}">${nom}</text>${e.id ? '' : `<text x="${W / 2}" y="${(y0 + y1) / 2}" text-anchor="middle">Inexploré</text>`}</g>`;
  });

  // Nœuds dessinés : parcourus, connus d'une quête passée, ou entrevus (voisins directs)
  const places = new Map(), cle = n => n.pos.rang + '/' + n.pos.col;
  const mettre = (n, etatN) => { if (!places.has(cle(n))) places.set(cle(n), { n, etatN }); };
  etat.trace.forEach(id => mettre(N[id], 'passe'));
  map.noeuds.forEach(n => connus.has(n.id) && visites.includes(n.chapitre) && mettre(n, 'connu'));
  etat.trace.forEach(id => N[id].liens.forEach(l => {
    const c = N[l.vers], numero = c.chapitre[1];
    if (visites.includes(c.chapitre) || !visites.some(v => v[1] === numero && numero)) mettre(c, 'flou');
  }));
  const dessines = new Map([...places.values()].map(p => [p.n.id, p]));
  const pas = new Set(etat.trace.slice(1).map((id, i) => etat.trace[i] + '>' + id));
  for (const { n, etatN } of places.values()) {
    if (etatN !== 'flou') for (const l of n.liens) {
      if (!dessines.has(l.vers)) continue;
      const c = N[l.vers], a = [x(n), y(n) + r], b = [x(c), y(c) - r], m = (b[1] - a[1]) * .45;
      const trait = `<path class="lien${pas.has(n.id + '>' + c.id) ? ' pas' : ''}" d="M${a}C${a[0]} ${a[1] + m} ${b[0]} ${b[1] - m} ${b}"/>`;
      liens = pas.has(n.id + '>' + c.id) ? liens + trait : trait + liens;
    }
    const g = GLYPHES[n.type] ?? (n.sauvegarde ? GLYPHES.arrivee : '');
    const ici = n.id === etat.noeud ? `<circle r="${r + 7}" style="fill:none;stroke:var(--trace);stroke-width:3"/>` : '';
    noeuds += `<g class="n ${n.type === 'combat' ? 'combat_' : n.type} ${etatN}" ${ici && 'id="ici"'} transform="translate(${x(n)} ${y(n)})"><circle r="${r}"/>${etatN === 'flou' ? '<text y="6" text-anchor="middle">?</text>' : `<path class="g" d="${g}"/>`}${ici}</g>`;
  }
  return `<svg width="${W}" viewBox="0 0 ${W} ${haut + total * H + 20}" role="img" aria-label="Chemin parcouru : ${etat.trace.length} étapes">${fond}${liens}${noeuds}</svg>`;
}
