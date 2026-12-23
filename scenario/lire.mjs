// Lit scenario/univers.json et les chapitres (P.md, A1.md … F.md), et vérifie qu'ils collent à la map.
//
//   ## 4c Titre du nœud
//   Texte, en paragraphes. *italique* et **gras** possibles.
//   - 5b : Libellé d'un choix          (chapitre voisin : - B2-1c : …)
//   ! Nom de l'ennemi                  (combats)
//   > Texte après la victoire          (combats)
//   ## 2c@cle Titre                    (variante de la page 2c, choisie par fins.json)
//
// Un nœud absent garde un texte provisoire : on peut écrire dans l'ordre qu'on veut.
import { existsSync, readFileSync } from 'node:fs';

// Typographie française : apostrophes courbes, espaces insécables autour des guillemets et de la ponctuation double
const typo = v => typeof v === 'string' ? v.replace(/'/g, '’').replace(/« /g, '«\u00a0').replace(/ ([»:;!?])/g, '\u00a0$1')
  : Array.isArray(v) ? v.map(typo)
  : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, w]) => [k, typo(w)])) : v;

export function lireScenario(map) {
  const N = Object.fromEntries(map.noeuds.map(n => [n.id, n])), noeuds = {}, erreurs = [], bilan = [];
  for (const { id: chap } of map.chapitres) {
    const f = new URL(chap + '.md', import.meta.url), tous = map.noeuds.filter(n => n.chapitre === chap);
    if (!existsSync(f)) { bilan.push(`${chap} 0/${tous.length}`); continue; }
    let t = null;
    readFileSync(f, 'utf8').split(/\r?\n/).forEach((l, i) => {
      const m = l.match(/^## (\S+) (.+)$/);
      if (m) {
        const id = `${chap}-${m[1]}`;
        if (!N[id.split('@')[0]]) erreurs.push(`${chap}.md ligne ${i + 1} : ${id} n'existe pas dans la map`);
        if (noeuds[id]) erreurs.push(`${chap}.md ligne ${i + 1} : ${id} écrit deux fois`);
        t = noeuds[id] = { titre: m[2].trim(), texte: '' };
      } else if (!t || l.startsWith('# ')) return;
      else if (l.startsWith('- ')) {
        const c = l.match(/^- (\S+) : (.+)$/);
        if (!c) return erreurs.push(`${chap}.md ligne ${i + 1} : choix illisible`);
        (t.choix ??= {})[c[1].includes('-') ? c[1] : `${chap}-${c[1]}`] = c[2].trim();
      } else if (l.startsWith('! ')) t.ennemi = l.slice(2).trim();
      else if (l.startsWith('> ')) t.victoire = l.slice(2).trim();
      else t.texte += l + '\n';
    });
    bilan.push(`${chap} ${tous.filter(n => noeuds[n.id]).length}/${tous.length}`);
  }
  const variantes = {};
  for (const id of Object.keys(noeuds)) if (id.includes('@')) { variantes[id] = noeuds[id]; delete noeuds[id]; }
  for (const [id, t] of Object.entries(noeuds)) {
    const n = N[id]; if (!n) continue;
    t.texte = t.texte.trim();
    if (!t.texte) erreurs.push(`${id} : texte vide`);
    const liens = n.liens.map(l => l.vers), ecrits = Object.keys(t.choix ?? {});
    ecrits.filter(v => !liens.includes(v)).forEach(v => erreurs.push(`${id} : pas de choix vers ${v} dans la map`));
    if (liens.length > 1) liens.filter(v => !ecrits.includes(v)).forEach(v => erreurs.push(`${id} : il manque le libellé du choix vers ${v}`));
    if ((n.type === 'combat') !== !!t.victoire) erreurs.push(`${id} : ${t.victoire ? 'texte de victoire sans combat' : 'il manque le texte de victoire'}`);
    if (t.ennemi && n.type !== 'combat') erreurs.push(`${id} : ennemi sans combat`);
  }
  const univers = JSON.parse(readFileSync(new URL('univers.json', import.meta.url), 'utf8'));
  for (const n of map.noeuds) {
    if (n.effet?.objet && !univers.objets[n.effet.objet]) erreurs.push(`univers.json : objet ${n.effet.objet} sans nom`);
    if (n.effet?.marque && !univers.marques[n.effet.marque]) erreurs.push(`univers.json : marque ${n.effet.marque} sans nom`);
  }
  const enquete = lireEnquete(N, variantes, erreurs);
  if (erreurs.length) throw new Error('Scénario à corriger :\n- ' + erreurs.join('\n- '));
  const mots = Object.values(noeuds).reduce((s, t) => s + `${t.titre} ${t.texte} ${t.victoire ?? ''}`.split(/\s+/).length, 0);
  console.log(`Scénario : ${Object.keys(noeuds).length} nœuds écrits sur ${map.noeuds.length}, ${mots} mots (${bilan.join(', ')})`);
  console.log(`Enquête : ${enquete.indices.length} indices, dont ${enquete.indices.filter(i => i.nom).length} pièces, et ${enquete.variantes.filter(v => v.fin).length} fins`);
  return typo({ univers, noeuds, enquete });
}

// indices.md et fins.json : ce que le joueur découvre, et les pages qui changent en conséquence
function lireEnquete(N, textes, erreurs) {
  const questions = [], indices = [];
  readFileSync(new URL('indices.md', import.meta.url), 'utf8').split(/\r?\n/).forEach((l, i) => {
    const q = l.match(/^## (\S+) (.+)$/), m = l.match(/^([-+]) (\S+) : (.+) \| (.+)$/);
    if (q) questions.push({ id: q[1], titre: q[2] });
    else if (m) {
      const [nom, texte] = m[1] === '+' ? m[3].split(/ : (.+)/) : [null, m[3]], noeuds = m[4].split(', ');
      noeuds.filter(id => !N[id]).forEach(id => erreurs.push(`indices.md ligne ${i + 1} : ${id} n'existe pas dans la map`));
      if (indices.some(x => x.id === m[2])) erreurs.push(`indices.md ligne ${i + 1} : ${m[2]} en double`);
      indices.push({ id: m[2], question: questions.at(-1)?.id, ...(nom && { nom }), texte, noeuds });
    } else if (l && !l.startsWith('#')) erreurs.push(`indices.md ligne ${i + 1} : illisible`);
  });
  const { variantes, echos } = JSON.parse(readFileSync(new URL('fins.json', import.meta.url), 'utf8'));
  const connu = (liste, ok) => (liste ?? []).filter(x => !ok(x)).forEach(x => erreurs.push(`fins.json : ${x} inconnu`));
  for (const v of variantes) {
    connu(v.si.passe, id => N[id]); connu(v.si.indices, id => indices.some(x => x.id === id));
    if (!v.cle) continue;
    const t = textes[`${v.noeud}@${v.cle}`];
    if (!t?.texte) erreurs.push(`${v.noeud}@${v.cle} : texte manquant`); else Object.assign(v, { titre: t.titre, texte: t.texte.trim() });
  }
  Object.keys(textes).filter(id => !variantes.some(v => id === `${v.noeud}@${v.cle}`)).forEach(id => erreurs.push(`${id} : aucune condition dans fins.json`));
  echos.forEach(e => connu(e.passe, id => N[id]));
  return { questions, indices, variantes, echos };
}
