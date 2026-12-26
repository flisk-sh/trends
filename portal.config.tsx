// Flisk Trends: its name, its menu and its screens.
import { lazy } from 'react';
import { ArrowTrendingUpIcon, CodeBracketIcon, DocumentTextIcon, FilmIcon, MapIcon, PuzzlePieceIcon, QuestionMarkCircleIcon, ShieldCheckIcon, WrenchIcon } from '@heroicons/react/24/outline';
import { definePortal } from './kit/config.ts';
import { useLive } from './src/find.ts';

const MapScreen = lazy(() => import('./src/pages/Map.tsx'));

export default definePortal({
  name: 'Flisk Trends',
  slug: 'trends',
  icon: ArrowTrendingUpIcon,
  menu: [
    { title: 'Trends', isTitleHidden: true, items: [
      { label: 'The map', to: '/', icon: MapIcon, picture: 'maps' },
      { label: 'Rising and falling', to: '/weeks', icon: ArrowTrendingUpIcon, picture: 'cilytics' },
      { label: 'How we count', to: '/how', icon: QuestionMarkCircleIcon, picture: 'library' },
    ] },
    { title: 'Start from', items: [
      { label: 'Play', to: '/on/play', icon: PuzzlePieceIcon, picture: 'games' },
      { label: 'Watch', to: '/on/watch', icon: FilmIcon, picture: 'videos' },
      { label: 'Build', to: '/on/build', icon: WrenchIcon, picture: 'ranker' },
    ] },
  ],
  screens: [
    { path: '/', title: 'The map', page: MapScreen, words: ['home', 'topics', 'mind map'] },
    { path: '/on/:id', title: 'The map', page: MapScreen },
    { path: '/weeks', title: 'Rising and falling', page: lazy(() => import('./src/pages/Weeks.tsx')), words: ['trends', 'weeks', 'numbers'] },
    { path: '/how', title: 'How we count', page: lazy(() => import('./src/pages/How.tsx')), words: ['privacy', 'sources', 'people'] },
  ],
  links: [
    { label: 'Help', href: 'https://learn.flisk.si/', icon: QuestionMarkCircleIcon },
    { label: 'Source', href: 'https://github.com/flisk-sh/trends', icon: CodeBracketIcon },
    { label: 'Privacy', href: 'https://flisk.si/privacy/', icon: ShieldCheckIcon },
    { label: 'Terms', href: 'https://flisk.si/terms/', icon: DocumentTextIcon },
  ],
  useLive,
});
