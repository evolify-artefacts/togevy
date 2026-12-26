// Fabrique les images de présentation à partir de vraies captures de l'appli (démonstration, personnes fictives).
// node tools/visuels.mjs ecrans fr | ecrans en | montages fr | montages en
import { serve, launch, sleep, ROOT } from './chrome.mjs'; import { mkdirSync } from 'node:fs';
const [quoi, lg = 'fr'] = process.argv.slice(2), en = lg === 'en', L = (f, e) => en ? e : f, RAW = ROOT + 'tools/.captures/', IMG = ROOT + 'images/', STORE = IMG + 'app-store/' + lg + '/';
for (const d of [RAW, STORE]) mkdirSync(d, { recursive: true });
const NOIR = '#0B0D12', PECHE = '#FFC4B0', CIEL = '#BFE0F5', MENTHE = '#BDE8D0', PERV = '#CBD0FF';
/** Dix affiches : nom, fond, écran, titre, sous-titre, pose. 1320 × 2868 : format accepté par l'App Store pour l'iPhone 6,9 pouces. */
const AFFICHES = [
  ['1-ensemble', NOIR, 'home-nuit', L('Ensemble, chaque jour.', 'Together, every day.'), '', 'ensemble'],
  ['2-quotidien', PECHE, 'home', L('Partage ton quotidien', 'Share your everyday'), L('Tes proches le voient, et personne d’autre', 'Your people see it, and nobody else')],
  ['3-proches', PERV, 'studio', L('Tes proches sur ton écran', 'Your people on your screen'), L('Des widgets à composer dans l’appli', 'Widgets you build inside the app')],
  ['4-exprime', CIEL, 'create', L('Exprime-toi autrement', 'Say it your own way'), L('Vingt façons de faire signe', 'Twenty ways to say hi')],
  ['5-organise', MENTHE, 'event', L('Organisez\u2011vous ensemble', 'Make plans together'), L('Sorties, sondages, listes', 'Plans, polls, lists')],
  ['6-decouvertes', PECHE, 'recos', L('Partagez vos découvertes', 'Share what you love'), L('Restos, films, lieux, musique', 'Food, films, places, music')],
  ['7-cercles', MENTHE, 'groups', L('Crée tes cercles', 'Make your circles'), L('À deux, entre amis, en famille', 'Couple, friends, family')],
  ['8-souvenirs', CIEL, 'calendrier', L('Des souvenirs qui restent', 'Memories that stay'), L('Retrouve chaque journée', 'Find every day again')],
  ['9-widgets', PERV, 'widget', L('Personnalise tes widgets', 'Make widgets your own'), L('Contenu, format, style', 'Content, size, style')],
  ['10-distance', NOIR, 'ping', L('Ensemble même à distance', 'Together, even apart'), L('Un petit signe, sans rien écrire', 'A little sign, no typing')],
];
const s = await serve(), b = await launch(); let raté = 0;
try {
  if (quoi === 'ecrans') {
    const p = await b.page({ dpr: 3 }); await p.go(s.url); await sleep(300); await p.ev(async en => { const U = await import('/js/store.js'); U.setPrefs({ lang: en ? 'en' : 'fr' }); }, en); await sleep(200);
    await p.tap(L('Juste regarder, avec des amis fictifs', 'Just look, with made-up friends')); await p.until(() => document.querySelector('.home .tile')); await sleep(1200);
    const U = (f, ...a) => p.ev(async (f, a) => { const U = await import('/js/ui.js'); U.closeAll(); await new Promise(r => setTimeout(r, 60)); U[f](...a); }, f, a), c = async (k, ms = 800) => { await sleep(ms); await p.shot(RAW + lg + '-' + k + '.jpg', null, { jpg: 1 }); };
    const mid = t => p.ev(t => Object.values(TOGEVY.S.groups).flatMap(g => [...g.moments.values()]).filter(m => m.type === t).sort((a, b) => b.at - a.at)[0].id, t);
    await c('home'); for (const t of ['groups', 'memories']) { await U('go', t); await c(t); } await p.tap(L('Calendrier', 'Calendar')); await c('calendrier');
    await U('go', 'me'); await c('me'); await U('push', 'studio', {}); await c('studio'); await p.tap(L('Modifier La bande', 'Edit The gang')).catch(() => p.tap(L('Modifier La bande', 'Edit La bande'))); await c('widget');
    await U('push', 'recos', {}); await c('recos'); await U('go', 'home'); await U('open', 'create'); await c('create'); await U('open', 'moment', { id: await mid('event') }); await c('event');
    await p.media(true, false); await U('go', 'home'); await c('home-nuit'); await p.ev(async () => { const U = await import('/js/ui.js'); U.closeAll(); U.flash({ ping: 'pense', text: 'Léa', ms: 9000 }); }); await c('ping', 1700);
    if (p.errors.length) { raté = 1; console.log(p.errors.slice(0, 4)); }
  } else {
    const p = await b.page({ w: 1320, h: 2868, dpr: 1, touch: false }); await p.go(s.url + 'tools/visuel.html'); await p.until(() => window.rendre);
    const R = k => '/tools/.captures/' + lg + '-' + k + '.jpg', f = async (file, w, h, o) => { await p.size(w, h, 1); await p.ev(o => window.rendre(o), o); await sleep(60); await p.shot(file, null, { jpg: file.endsWith('.jpg') }); };
    if (quoi === 'montages') {
      for (const [n, fond, e, titre, sous, duo] of AFFICHES) await f(STORE + n + '.jpg', 1320, 2868, { type: '', fond, ecrans: [R(e)], titre, sous, duo });
      const T = L('Ensemble, chaque jour.', 'Together, every day.'), S = L('Une photo, une humeur, un petit signe, pour tes proches seulement.', 'A photo, a mood, a little sign, just for your people.');
      await f(IMG + `github-banniere-${lg}.jpg`, 1600, 640, { type: 'large', fond: NOIR, ecrans: [R('home'), R('create')], titre: T, sous: S, duo: 'ensemble' });
      await f(IMG + `carre-${lg}.jpg`, 1080, 1080, { type: 'carre', fond: NOIR, ecrans: [R('home')], titre: T, duo: 'ensemble' });
      await f(IMG + `histoire-${lg}.jpg`, 1080, 1920, { type: 'histoire', fond: PECHE, ecrans: [R('create')], titre: L('Vingt façons de faire signe', 'Twenty ways to say hi') });
      if (!en) { for (const [i, k] of ['home', 'create', 'groups', 'event', 'recos', 'calendrier', 'widget', 'home-nuit'].entries()) await f(IMG + `ecran-${i + 1}.jpg`, 780, 1688, { type: 'brut', fond: '#FFF', ecrans: [R(k)] });
        await f(ROOT + 'thumb.png', 1200, 630, { type: 'large', fond: NOIR, ecrans: [R('home'), R('create')], titre: T, sous: S, duo: 'ensemble' });
        await f(IMG + 'couverture-carree.png', 1080, 1080, { type: 'carre', fond: NOIR, ecrans: [R('home')], titre: T, duo: 'ensemble' });
        await f(IMG + 'widget-carre.png', 648, 648, { type: 'icone', fond: NOIR, duo: 'ensemble' }); }
    }
    if (p.errors.length) { raté = 1; console.log(p.errors.slice(0, 4)); }
  }
  console.log('fini', quoi, lg);
} catch (e) { raté = 1; console.log('ERREUR', e.message); } finally { await b.close(); s.close(); } process.exit(raté);
