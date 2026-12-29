// Elenco modificabile: quantità, prezzi e link. I "punti" sono i nomi in modello/punti.json.
const P = 'https://www.ikea.com/it/it/p/';
export const rilevato = '29 dicembre 2026';
const comuni = [
  { id: 'anta', nome: 'KALLAX anta', desc: 'Effetto rovere sbiancato, 33×33 cm', uso: 'Nasconde le cose ingombranti', q: 2, prezzo: 10, url: P + 'kallax-struttura-interna-con-anta-effetto-rovere-con-mordente-bianco-30324507/', punti: ['anta', 'anta2'] },
  { id: 'cassetti', nome: 'KALLAX 2 cassetti', desc: 'Bianco, 33×33 cm', uso: 'Telecomandi, cavi, caricatori', q: 1, prezzo: 15, url: P + 'kallax-struttura-interna-con-2-cassetti-bianco-70286645/', punti: ['cassetti'] },
  { id: '4ripiani', nome: 'KALLAX 4 ripiani', desc: 'Bianco, 33×33 cm', uso: 'Documenti e quaderni', q: 1, prezzo: 20, url: P + 'kallax-struttura-interna-con-4-ripiani-bianco-40423719/', punti: ['4ripiani'] },
  { id: '1ripiano', nome: 'KALLAX 1 ripiano', desc: 'Bianco, 33×33 cm', uso: 'Sdoppia il vano per oggetti bassi', q: 1, prezzo: 10, url: P + 'kallax-struttura-interna-con-1-ripiano-bianco-20423720/', punti: ['1ripiano'] },
];
export const versioni = {
  A: { nome: 'Cestini naturali', render: ['kallax_A', 'scrivania_A'], prodotti: [...comuni,
    { id: 'lustigkurre', nome: 'LUSTIGKURRE cestino', desc: 'Giacinto d’acqua, 32×33×32 cm', uso: 'Borse, sciarpe, accessori', q: 4, prezzo: 13, url: P + 'lustigkurre-cestino-naturale-giacinto-dacqua-pianta-erbacea-30457328/', punti: ['LUSTIGKURRE'], nota: 'Online in set da 2' }] },
  B: { nome: 'Contenitori in tessuto', render: ['kallax_B', 'scrivania_B'], prodotti: [...comuni,
    { id: 'drona', nome: 'DRÖNA contenitore', desc: 'Grigio scuro, 33×38×33 cm', uso: 'Borse, sciarpe, accessori', q: 4, prezzo: 3.5, url: P + 'droena-contenitore-grigio-scuro-10443974/', punti: ['DRONA'], nota: 'Online in set da 2' },
    { id: 'divisorio', nome: 'DRÖNA divisorio', desc: 'Bianco, 33×33 cm', uso: 'Divide in due ogni contenitore', q: 4, prezzo: 1.5, url: P + 'droena-divisorio-per-contenitore-bianco-30632025/', punti: ['DIVISORIO'] }] },
};
