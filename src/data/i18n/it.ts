// DECOROSA — Italian copy (default locale). The `Dict` type is the contract every
// locale must satisfy; en.ts imports and conforms to it.
export type Dict = {
  meta: { title: string; description: string };
  nav: {
    enter: string;
    contacts: string;
    back: string;
    close: string;
  };
  /** the site menu; `sections` keyed by the showcase panels' ids */
  menu: { label: string; open: string; home: string; sections: Record<string, string> };
  slogan: { lead: string; items: string[] };
  contacts: {
    heading: string;
    intro: string;
    email: string;
    instagram: string;
    /** the mail form; `fallback` shows when no form endpoint is configured */
    form: {
      title: string;
      name: string;
      email: string;
      message: string;
      submit: string;
      sending: string;
      sent: string;
      error: string;
      fallback: string;
      /** the link to the privacy notice, under the submit button */
      privacy: string;
    };
  };
  /** the privacy notice page: titled sections, one paragraph each */
  privacy: { heading: string; sections: { title: string; body: string }[] };
  /** small line under each showcase panel title, keyed by panel id (panels.ts) */
  /** hint: the caption on the click hints at the panels; descend: the scroll hint's,
      bottom-right */
  showcase: { hint: string; descend: string; subtitles: { bio: string; works: string; 'dark-side': string } };
  bio: { heading: string };
  /** the caption on the lateral runs' scroll hint (bio, works) */
  scrollHint: string;
  /** hint: the caption on the cards' click hints; available, commissioned: their stars */
  works: { heading: string; backToShowcase: string; hint: string; available: string; commissioned: string };
  /** an artifact's detail page: the label of its year, the link to the next one that closes it */
  artifact: { year: string; next: string; keepScrolling: string };
  darkSide: {
    heading: string;
    /** two rows, rendered staggered under the title */
    intro: [string, string];
    /** the accordion: two panels of text with a mail form + the product list's own label.
        In Commissioni the visitor can pick one of three options: `furniture`'s two, both
        completed by the `newLife` line, or `scratch`; `after` follows them */
    commissioni: {
      title: string;
      body: string;
      furniture: [string, string];
      newLife: string;
      scratch: string;
      after: [string, string];
    };
    collaborazioni: { title: string; body: string };
    prodotti: { title: string };
  };
};

export const it: Dict = {
  meta: {
    title: 'DECOROSA',
    description:
      'Un progetto artistico che dà nuova vita a mobili, tessuti, oggetti e ambienti.',
  },
  nav: {
    enter: 'Entra nel mood',
    contacts: 'Contatti',
    back: 'Indietro',
    close: 'Chiudi',
  },
  menu: {
    label: 'Menu',
    open: 'Apri il menu',
    home: 'DECOROSA, pagina iniziale',
    sections: { bio: 'Bio', works: 'Opere', 'dark-side': 'Dark Side of the Mood' },
  },
  slogan: {
    lead: 'Un progetto artistico che vuole dare nuova vita a qualcosa che non sapevi potesse essere «bello»',
    items: ['Un mobile', 'Un tessuto', 'Un oggetto', 'Un ambiente'],
  },
  contacts: {
    heading: 'Contatti',
    intro: 'Per collaborazioni, commissioni e progetti su misura.',
    email: 'ciao@decorosa.art',
    instagram: '@decor.osa',
    form: {
      title: 'Scrivimi',
      name: 'Nome',
      email: 'La tua email',
      message: 'Messaggio',
      submit: 'Invia',
      sending: 'Invio in corso…',
      sent: 'Messaggio inviato. Ti rispondo presto!',
      error: 'Invio non riuscito. Riprova o scrivimi direttamente a ciao@decorosa.art.',
      fallback: 'Apro il tuo programma di posta…',
      privacy: 'Informativa privacy',
    },
  },
  privacy: {
    heading: 'Informativa privacy',
    sections: [
      {
        title: 'Lorem ipsum',
        body: 'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.',
      },
      {
        title: 'Dolor sit amet',
        body: 'Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.',
      },
      {
        title: 'Consectetur adipiscing',
        body: 'Sed ut perspiciatis unde omnis iste natus error sit voluptatem accusantium doloremque laudantium, totam rem aperiam, eaque ipsa quae ab illo inventore veritatis et quasi architecto beatae vitae dicta sunt explicabo.',
      },
      {
        title: 'Sed do eiusmod',
        body: 'Nemo enim ipsam voluptatem quia voluptas sit aspernatur aut odit aut fugit, sed quia consequuntur magni dolores eos qui ratione voluptatem sequi nesciunt. Neque porro quisquam est, qui dolorem ipsum quia dolor sit amet.',
      },
      {
        title: 'Tempor incididunt',
        body: 'Ut enim ad minima veniam, quis nostrum exercitationem ullam corporis suscipit laboriosam, nisi ut aliquid ex ea commodi consequatur. Quis autem vel eum iure reprehenderit qui in ea voluptate velit esse quam nihil molestiae consequatur.',
      },
      {
        title: 'Ut labore',
        body: 'At vero eos et accusamus et iusto odio dignissimos ducimus qui blanditiis praesentium voluptatum deleniti atque corrupti quos dolores et quas molestias excepturi sint occaecati cupiditate non provident.',
      },
    ],
  },
  showcase: {
    hint: 'clicca',
    descend: 'scendi dalle nuvole',
    subtitles: {
      bio: 'Chi sono e le cose che ho fatto',
      works: 'Quello che creo',
      'dark-side': 'Bisogna anche occuparsi degli aspetti più pratici',
    },
  },
  bio: {
    heading: 'I AM',
  },
  scrollHint: 'scorri lateralmente',
  works: {
    heading: 'MY',
    backToShowcase: 'Torna al menù',
    hint: 'clicca',
    available: 'disponibile',
    commissioned: 'commissione',
  },
  artifact: {
    year: 'Anno di realizzazione',
    next: 'Prossima opera',
    keepScrolling: 'Continua a scorrere',
  },
  darkSide: {
    heading: 'DARK SIDE OF THE MOOD',
    intro: [
      'La sezione dedicata a tutti gli aspetti pratici e organizzativi',
      'che sorreggono la giocosità',
    ],
    commissioni: {
      title: 'Commissioni',
      body: 'Il modo in cui si svolge la fetta più corposa del mio lavoro: lo stile di Decorosa che incontra i tuoi gusti, le tue idee, i tuoi desideri in un lavoro progettato su misura per te.',
      furniture: ['Hai un mobile a cui tieni', 'Posso trovarti io un mobile'],
      newLife: 'a cui dare una vita nuova.',
      scratch: 'Vuoi che parta da zero con un ricamo, grafiche o altro?',
      after: [
        'Conosciamoci! Ci scambieremo le nostre impressioni, ti farò entrare nel mood, ti darò un’idea dello stile e un range di preventivo.',
        'A quel punto la seconda fase: se ti piacerà, potrò fare il progetto grafico (50€) e il preventivo definitivo.',
      ],
    },
    collaborazioni: {
      title: 'Collaborazioni',
      body: 'Non è propriamente un oggetto che ti serve ma è il mio sguardo creativo? Parlami del tuo progetto e posso entrare a farne parte!',
    },
    prodotti: {
      title: 'Prodotti disponibili',
    },
  },
};

export default it;
