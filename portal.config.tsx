// Flisk Trends: its name, its menu and its screens.
import { lazy } from 'react';
import { ArrowTrendingUpIcon, CodeBracketIcon, DocumentTextIcon, FilmIcon, FireIcon, SparklesIcon, TrophyIcon, AcademicCapIcon, MapIcon, PuzzlePieceIcon, QuestionMarkCircleIcon, ShieldCheckIcon, WrenchIcon } from '@heroicons/react/24/outline';
import { definePortal, type MenuSection } from './kit/config.ts';
import { useLive } from './src/find.ts';

const MapScreen = lazy(() => import('./src/pages/Map.tsx'));

export const ROWS: MenuSection[] = [
  { title: 'Trends', isTitleHidden: true, items: [
    { label: 'Explore', to: '/', icon: MapIcon, picture: 'maps' },
    { label: 'The race', to: '/race', icon: TrophyIcon, picture: 'grow' },
    { label: 'Trending now', to: '/now', icon: FireIcon, picture: 'trends' },
    { label: 'What is new', to: '/latest', icon: SparklesIcon, picture: 'studio' },
    { label: 'Compare', to: '/time', icon: ArrowTrendingUpIcon, picture: 'cilytics' },
    { label: 'How we count', to: '/how', icon: QuestionMarkCircleIcon, picture: 'library' },
  ] },
  { title: 'Start from', items: [
    { label: 'Play', to: '/on/play', icon: PuzzlePieceIcon, picture: 'games' },
    { label: 'Watch', to: '/on/watch', icon: FilmIcon, picture: 'videos' },
    { label: 'Build', to: '/on/build', icon: WrenchIcon, picture: 'ranker' },
    { label: 'Learn', to: '/on/learn', icon: AcademicCapIcon, picture: 'learn-ai' },
  ] },
];

export default definePortal({
  name: 'Flisk Trends',
  slug: 'trends',
  picture: 'trends',
  icon: ArrowTrendingUpIcon,
  // Open to everybody, so no page asks the Worker who is there (docs/adr/0002).
  hasNoSignIn: true,
  // The rows come from useLive, so that each can say its answer.
  menu: [],
  screens: [
    { path: '/', title: 'Explore', page: MapScreen, words: ['home', 'map', 'search', 'topics', 'mind map'] },
    { path: '/on/:id', title: 'The map', page: MapScreen },
    { path: '/race', title: 'The race', page: lazy(() => import('./src/pages/Race.tsx')), words: ['week', 'rank', 'stars', 'lead'] },
    { path: '/now', title: 'Trending now', page: lazy(() => import('./src/pages/Now.tsx')), words: ['hot', 'stars', 'products', 'table', 'download'] },
    { path: '/latest', title: 'What is new', page: lazy(() => import('./src/pages/New.tsx')), words: ['latest', 'added', 'months'] },
    { path: '/time', title: 'Compare', page: lazy(() => import('./src/pages/Time.tsx')), words: ['trends', 'chart', 'over time', 'year', 'hours', 'days', 'rising', 'falling'] },
    { path: '/how', title: 'How we count', page: lazy(() => import('./src/pages/How.tsx')), words: ['privacy', 'sources', 'people'] },
  ],
  links: [
    { label: 'Learn', href: 'https://learn.flisk.si/', icon: QuestionMarkCircleIcon },
    { label: 'Source', href: 'https://github.com/flisk-sh/trends', icon: CodeBracketIcon },
    { label: 'Privacy', href: 'https://flisk.si/privacy/', icon: ShieldCheckIcon },
    { label: 'Terms', href: 'https://flisk.si/terms/', icon: DocumentTextIcon },
  ],
  useLive: () => useLive(ROWS),
});
