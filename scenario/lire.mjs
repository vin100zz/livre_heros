// Lit scenario/univers.json et les chapitres (P.md, A1.md … F.md), et vérifie qu'ils collent à la map.
//
//   ## 4c Titre du nœud
//   Texte, en paragraphes. *italique* et **gras** possibles.
//   - 5b : Libellé d'un choix          (chapitre voisin : - B2-1c : …)
//   ! Nom de l'ennemi                  (combats)
//   > Texte après la victoire          (combats)
//
// Un nœud absent garde un texte provisoire : on peut écrire dans l'ordre qu'on veut.
import { existsSync, readFileSync } from 'node:fs';

// Typographie française : apostrophes courbes, espaces insécables autour des guillemets et de la ponctuation double
const typo = v => typeof v === 'string' ? v.replace(/'/g, '’').replace(/« /g, '«\u00a0').replace(/ ([»:;!?])/g, '\u00a0$1')
  : Object.fromEntries(Object.entries(v).map(([k, w]) => [k, typo(w)]));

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
        if (!N[id]) erreurs.push(`${chap}.md ligne ${i + 1} : ${id} n'existe pas dans la map`);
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
  if (erreurs.length) throw new Error('Scénario à corriger :\n- ' + erreurs.join('\n- '));
  const mots = Object.values(noeuds).reduce((s, t) => s + `${t.titre} ${t.texte} ${t.victoire ?? ''}`.split(/\s+/).length, 0);
  console.log(`Scénario : ${Object.keys(noeuds).length} nœuds écrits sur ${map.noeuds.length}, ${mots} mots (${bilan.join(', ')})`);
  return typo({ univers, noeuds });
}
