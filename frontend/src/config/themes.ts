export const THEMES = [
  {
    id: 'internet-club',
    name: 'Internet Club',
    bg: '#dcd5fa',
    surface: '#fffdf5',
    accent: '#ffca72',
    secondary: '#f5b9d4',
    ink: '#302449',
  },
  {
    id: 'bubblegum',
    name: 'Bubblegum',
    bg: '#f9cfe1',
    surface: '#fff9f4',
    accent: '#c8b6fa',
    secondary: '#f9de91',
    ink: '#452a46',
  },
  {
    id: 'blue-nostalgia',
    name: 'Blue Nostalgia',
    bg: '#c7e3f9',
    surface: '#fffdf4',
    accent: '#ffe17d',
    secondary: '#f4bcd5',
    ink: '#263c57',
  },
  {
    id: 'lemon-pop',
    name: 'Lemon Pop',
    bg: '#f8e9a3',
    surface: '#fffef4',
    accent: '#ffac98',
    secondary: '#c9d9a7',
    ink: '#38372a',
  },
] as const;

export type Theme = (typeof THEMES)[number]['id'];