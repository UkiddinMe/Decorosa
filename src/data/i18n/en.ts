import type { Dict } from './it';

export const en: Dict = {
  meta: {
    title: 'DECOROSA',
    description:
      'An artistic project giving new life to furniture, fabrics, objects and spaces.',
  },
  nav: {
    enter: 'Get in the mood',
    contacts: 'Contact',
    back: 'Back',
    close: 'Close',
  },
  menu: {
    label: 'Menu',
    open: 'Open the menu',
    home: 'DECOROSA, home page',
    sections: { bio: 'Bio', works: 'Works', 'dark-side': 'Dark Side of the Mood' },
  },
  slogan: {
    lead: 'An artistic project that gives new life to something you never knew could be «beautiful»',
    items: ['A piece of furniture', 'A fabric', 'An object', 'A space'],
  },
  contacts: {
    heading: 'Contact',
    intro: 'For collaborations, commissions and bespoke projects.',
    email: 'ciao@decorosa.art',
    instagram: '@decor.osa',
    form: {
      title: 'Write to me',
      name: 'Name',
      email: 'Your email',
      message: 'Message',
      submit: 'Send',
      sending: 'Sending…',
      sent: 'Message sent. I will get back to you soon!',
      error: 'Sending failed. Try again, or write to me at ciao@decorosa.art.',
      fallback: 'Opening your mail app…',
      privacy: 'Privacy notice',
    },
  },
  privacy: {
    heading: 'Privacy notice',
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
    hint: 'click',
    descend: 'come down to earth',
    subtitles: {
      bio: "Who I am and the things I've done",
      works: 'What I create',
      'dark-side': 'Someone has to take care of the practical side too',
    },
  },
  bio: {
    heading: 'I AM',
  },
  scrollHint: 'Scroll laterally',
  works: {
    heading: 'MY',
    backToShowcase: 'Back to the menu',
    hint: 'click',
    available: 'available',
    commissioned: 'commission',
  },
  artifact: {
    year: 'Year of creation',
    next: 'Next work',
    keepScrolling: 'Keep scrolling',
  },
  darkSide: {
    heading: 'DARK SIDE OF THE MOOD',
    intro: [
      'The section devoted to all the practical and organisational aspects',
      'that hold up the playfulness',
    ],
    commissioni: {
      title: 'Commissions',
      body: 'The way the largest share of my work takes place: the style of Decorosa meeting your tastes, your ideas, your wishes in a piece of work designed to measure for you.',
      furniture: ['You have a piece of furniture you care about', 'I can find you a piece of furniture myself'],
      newLife: 'to give a new life to.',
      scratch: 'Would you like me to start from scratch with embroidery, graphics or something else?',
      after: [
        'Let’s get to know each other! We’ll exchange our impressions, I’ll bring you into the mood, I’ll give you an idea of the style and a price range.',
        'At that point, the second phase: if you like it, I can do the graphic design (€50) and the final quote.',
      ],
    },
    collaborazioni: {
      title: 'Collaborations',
      body: 'Is what you need not exactly an object but my creative eye? Tell me about your project and I can become part of it!',
    },
    prodotti: {
      title: 'Available products',
    },
  },
};

export default en;
