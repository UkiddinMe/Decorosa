// DECOROSA — the single source of truth for the artist's artifacts ("MY" section).
// They are shown as a finite lateral run on /opere (/en/works) and each one gets
// its own detail page at /opere/<id> (/en/works/<id>) — sideways, or downwards for a collection.
// Adding an artifact = append here + its cut-out at public/assets/artifacts/<id>.webp
// (build-image-assets.py) + (only if it needs a new aesthetic) a worlds/* component
// registered in ArtifactPage.

import { tigerArt } from './panels';

export type WorldKind = 'disco' | 'jungle' | 'desert';

export interface Chapter {
  title: string;
  body?: string;
}

export interface Artifact {
  /** slug; also the cut-out's name, public/assets/artifacts/<id>.webp */
  id: string;
  /** which worlds/* component renders the scenery of its detail page */
  world: WorldKind;
  /** still up for grabs: listed on the dark-side page and starred in the works run */
  available?: boolean;
  /** made to order: starred too in the works run, in black and only for a moment */
  commissioned?: boolean;
  /**
   * Shows the tiger chest cut-out (the showcase's "MY" piece, `tigerArt` in panels.ts)
   * in place of the card plate, opening its mouth while live (pieces.ts).
   */
  tiger?: boolean;
  /**
   * A collection of works rather than one piece: its page runs downwards on every screen
   * (not sideways on landscape ones), to read as something other than a single work's.
   */
  collection?: boolean;
  /** the year it was made, shown under the texts of its page (YearMade) */
  year?: number;
  /** intrinsic size of the cut-out (every artifact but the tiger has one) */
  image?: { w: number; h: number };
  /**
   * localized text; `chapters` are the extra text blocks of a page told as a story
   * (stories/*, registered in ArtifactPage), in the order the story shows them
   */
  i18n: Record<
    'it' | 'en',
    { title: string; subtitle?: string; body?: string; chapters?: Chapter[] }
  >;
}

/** Ricami's works in page order, their titles the same in both languages; '' = untitled: a
    quote beside it instead (its lettering is drawn: scripts/build-ricami-quote.py) */
const ricamiWorks = (quote: string): Chapter[] => [
  { title: 'Lègge della giungla' },
  { title: 'Cor va' },
  { title: "Vorrei come le mangrovie far radici nell'acqua" },
  { title: 'Equilibrista' },
  { title: '', body: quote },
  { title: 'Tigrillo (Sognando Rousseau)' },
  { title: 'Matisse su zaino' },
  { title: 'I Farlocchi' },
  { title: 'Giungla Casalinga' },
];

export const artifacts: Artifact[] = [
  {
    // First of the run, and the one the tiger chest stands for: its card *is* the piece.
    id: 'tigre-contro-tigre',
    world: 'jungle',
    tiger: true,
    year: 2021,
    i18n: {
      it: {
        title: 'Tigre contro tigre',
        subtitle: 'Una tigre che porta gioie',
        chapters: [
          {
            title: 'Cofanetto portagioie con sembianze di tigre',
            body: "Simbolo di grinta e forza, rappresentate anche dalle evidenti fauci che sfoggia quando apre la bocca. All'interno è presente uno specchio in cui trovare riflessa la tigre che c'è in ognuno di noi.",
          },
        ],
      },
      en: {
        title: 'Tigre contro tigre',
        subtitle: 'A tiger that brings joy',
        chapters: [
          {
            title: 'Jewellery box in the guise of a tiger',
            body: 'A symbol of grit and strength, embodied too by the prominent jaws it shows off when it opens its mouth. Inside is a mirror in which to find the reflection of the tiger that lives in each of us.',
          },
        ],
      },
    },
  },
  {
    id: 'attacchini',
    image: { w: 597, h: 1043 },
    world: 'disco',
    year: 2018,
    i18n: {
      it: {
        title: 'Gli attacchini',
        body: 'Tipico pannello in legno utilizzato negli ingressi di ogni casa degli anni sessanta che si rispetti. La funzione è quella di accogliere e far appendere i cappotti agli ospiti. Sotto i tre appendini ho rappresentato tre tacchini, ed è venuto da sé chiamare l\'opera "gli attacchini".',
      },
      en: {
        title: 'Attacchini',
        body: 'A typical wooden panel, used in the entrance hall of every self-respecting home of the 1960s. Its purpose is to welcome guests and let them hang up their coats. Under the three hooks I depicted three turkeys, and calling the work "gli attacchini" came naturally.',
      },
    },
  },
  {
    id: 'si-sta-come',
    commissioned: true,
    image: { w: 932, h: 829 },
    world: 'desert',
    year: 2018,
    i18n: {
      it: {
        title: "Si sta come d'inverno sui tavoli le foglie",
        body: "Tavolino su commissione con effetto marmorizzato e venature nere, quasi a raffigurare un'elegante foglia sul piano d'appoggio.",
      },
      en: {
        title: "Si sta come d'inverno sui tavoli le foglie",
        body: 'A small table made to commission, with a marbled effect and black veining, almost as if to depict an elegant leaf on the tabletop.',
      },
    },
  },
  {
    id: 'giungla-dei-colori',
    image: { w: 842, h: 1200 },
    world: 'disco',
    year: 2020,
    i18n: {
      it: {
        title: 'La giungla dei colori primari',
        body: "Cercando di restare fedele all'origine del colore, utilizzando solo i colori primari e il loro potenziale creativo, ho raffigurato su questi panchetti tre tipi di giungle a me care, passando da una pantera in un mondo onirico a delle tigri rappresentate in modo più infantile ad un ghepardo dalle linee più pulite.",
      },
      en: {
        title: 'Giungla dei colori primari',
        body: 'Trying to stay true to the origin of colour, using only the primary colours and their creative potential, I depicted on these stools three kinds of jungle dear to me, going from a panther in a dreamlike world to tigers portrayed in a more childlike way to a cheetah with cleaner lines.',
      },
    },
  },
  {
    id: 'drago',
    image: { w: 1022, h: 1200 },
    world: 'jungle',
    year: 2024,
    i18n: {
      it: {
        title: "L'anno del drago di legno",
        body: "Ho scoperto pochi giorni prima del capodanno cinese che questo sarebbe stato l'anno del drago di legno e ho deciso di dedicare questo pezzo al simbolo di fortuna e prosperità.",
      },
      en: {
        title: 'The Year of the Wood Dragon',
        body: 'A few days before Chinese New Year I found out that this would be the year of the wood dragon, and I decided to dedicate this piece to the symbol of good fortune and prosperity.',
      },
    },
  },
  {
    id: 'llorona',
    available: true,
    year: 2025,
    image: { w: 1064, h: 1200 },
    world: 'desert',
    i18n: {
      it: {
        title: 'La Llorona',
        subtitle: "(sogni d'oro)",
        body: 'Piccola scrivania (bureau à cylindre) unica e dipinta a mano con decorazioni dorate e oniriche. Per trasformare lo spazio di casa in un piccolo sogno quotidiano.',
        chapters: [
          {
            title: 'Lorem ipsum dolor',
            body: 'Sed ut perspiciatis unde omnis iste natus error sit voluptatem accusantium doloremque laudantium, totam rem aperiam, eaque ipsa quae ab illo inventore veritatis.',
          },
        ],
      },
      en: {
        title: 'Llorona',
        subtitle: '(sweet dreams)',
        body: 'A small, one-of-a-kind writing desk (bureau à cylindre), hand-painted with golden, dreamlike decorations. To turn the space of a home into a small everyday dream.',
        chapters: [
          {
            title: 'Lorem ipsum dolor',
            body: 'Sed ut perspiciatis unde omnis iste natus error sit voluptatem accusantium doloremque laudantium, totam rem aperiam, eaque ipsa quae ab illo inventore veritatis.',
          },
        ],
      },
    },
  },
  {
    id: 'metto-il-becco',
    commissioned: true,
    image: { w: 665, h: 1200 },
    world: 'jungle',
    year: 2022,
    i18n: {
      it: {
        title: 'Metto il becco nelle vostre credenze',
        body: "Trasformazione di una classica credenza in legno in un pezzo di giungla casalinga che racchiude un cuore di tanti colori. All'esterno l'unico elemento colorato sono i becchi dei tucani, che danno il titolo all'opera; mentre all'interno si cela un'esplosione delle più disparate cromie. Lavoro per commissione per una casa Torinese.",
      },
      en: {
        title: 'Metto il becco nelle vostre credenze',
        body: "The transformation of a classic wooden sideboard into a piece of homely jungle that holds a heart of many colours. On the outside, the only coloured element is the toucans' beaks, which give the work its title; while inside hides an explosion of the most varied hues. Work made to commission for a home in Turin.",
      },
    },
  },
  {
    id: 'divano',
    available: true,
    image: { w: 653, h: 591 },
    world: 'jungle',
    i18n: {
      it: {
        title: 'Melobramo sul divano',
        subtitle: 'Lorem ipsum',
        body: 'Temporibus autem quibusdam et aut officiis debitis aut rerum necessitatibus saepe eveniet ut et voluptates.',
      },
      en: {
        title: 'Melobramo sul divano',
        subtitle: 'Lorem ipsum',
        body: 'Temporibus autem quibusdam et aut officiis debitis aut rerum necessitatibus saepe eveniet ut et voluptates.',
      },
    },
  },
  {
    id: 'supportiamo',
    commissioned: true,
    image: { w: 1200, h: 1106 },
    world: 'jungle',
    year: 2018,
    i18n: {
      it: {
        title: 'Supportiamo la giungla televisiva',
        body: 'Con questo mobile potrai approdare in un mondo fantastico e fantasioso ancor prima di accendere il tuo televisore. Il lavoro su commissione è andato ad arredare una casa Sassolese.',
      },
      en: {
        title: 'Supportiamo la giungla televisiva',
        body: 'With this piece of furniture you can land in a fantastic, fanciful world even before switching on your television. The commissioned work went to furnish a home in Sassuolo.',
      },
    },
  },
  {
    id: 'le-jeu-de-vivre',
    commissioned: true,
    image: { w: 915, h: 1200 },
    world: 'disco',
    year: 2024,
    i18n: {
      it: {
        title: 'Le jeu de vivre',
        body: 'Cassetto da tipografo riconvertito a quadro su temi giocosi. Il lavoro su commissione, arreda ora una zona giochi di una casa piena di vita, da qui il titolo: il gioco di vivere.',
      },
      en: {
        title: 'Le jeu de vivre',
        body: "A printer's type drawer converted into a picture on playful themes. The commissioned work now furnishes the play area of a home full of life, hence the title: the game of living.",
      },
    },
  },
  {
    // A collection, not one piece: its card is the waterfall jacket; its page hangs the
    // other garments on a line, one `chapters` entry per garment (the label sewn on its
    // photo), in the order VestitiStory hangs them.
    id: 'vestiti',
    image: { w: 926, h: 1200 },
    world: 'jungle',
    i18n: {
      it: {
        title: 'Vestiti',
        subtitle: 'The Upcycling Way',
        body: 'Temporibus autem quibusdam et aut officiis debitis aut rerum necessitatibus saepe eveniet ut et voluptates.',
        chapters: [
          { title: 'Lorem ipsum', body: 'Dolor sit amet' },
          { title: 'Consectetur', body: 'Adipiscing elit' },
          { title: 'Sed do eiusmod', body: 'Tempor incididunt' },
          { title: 'Ut labore', body: 'Et dolore magna' },
          { title: 'Aliqua enim', body: 'Ad minim veniam' },
          { title: 'Quis nostrud', body: 'Exercitation ullamco' },
          { title: 'Laboris nisi', body: 'Ut aliquip ex ea' },
        ],
      },
      en: {
        title: 'Clothing',
        subtitle: 'The Upcycling Way',
        body: 'Temporibus autem quibusdam et aut officiis debitis aut rerum necessitatibus saepe eveniet ut et voluptates.',
        chapters: [
          { title: 'Lorem ipsum', body: 'Dolor sit amet' },
          { title: 'Consectetur', body: 'Adipiscing elit' },
          { title: 'Sed do eiusmod', body: 'Tempor incididunt' },
          { title: 'Ut labore', body: 'Et dolore magna' },
          { title: 'Aliqua enim', body: 'Ad minim veniam' },
          { title: 'Quis nostrud', body: 'Exercitation ullamco' },
          { title: 'Laboris nisi', body: 'Ut aliquip ex ea' },
        ],
      },
    },
  },
  {
    // A collection, not one piece: its card is the artist's drawing of a spool and needle;
    // its page (RicamiStory) shows the embroideries down a running stitch, one `chapters`
    // entry per work (its caption), in the order the story lays them out.
    id: 'ricami',
    collection: true,
    image: { w: 303, h: 850 },
    world: 'jungle',
    i18n: {
      it: {
        title: 'Ricami',
        body: "Questa è una selezione dei tanti ricami che negli anni hanno contribuito a riempirmi il tempo libero. Iniziati un po' per gioco, hanno poi preso strade fantasiose diventando elementi di arredo e non solo.",
        chapters: ricamiWorks('Un uomo serve a una donna come una bici a un pesce'),
      },
      en: {
        title: 'Embroidery',
        body: 'This is a selection of the many embroideries that have helped fill my free time over the years. Begun somewhat for fun, they then took imaginative paths, becoming furnishing pieces and more.',
        chapters: ricamiWorks('A woman needs a man like a fish needs a bicycle'),
      },
    },
  },
];

/** The artifact's cut-out (not the tiger's: that one is `tigerArt` in panels.ts). */
export const artifactImage = (a: Artifact): string => `/assets/artifacts/${a.id}.webp`;

/** Any artifact's still picture and its size, the tiger's included. */
export const artifactArt = (a: Artifact) =>
  a.tiger ? tigerArt.image : a.image && { src: artifactImage(a), ...a.image };

/** The ones still up for grabs — the dark-side page lists only these. */
export const availableArtifacts = artifacts.filter((a) => a.available);

export const artifactPath = (id: string, lang: 'it' | 'en'): string =>
  lang === 'it' ? `/opere/${id}` : `/en/works/${id}`;
