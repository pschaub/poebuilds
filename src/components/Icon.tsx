const PATHS = {
  play: <path d="M7 4.5v15l12-7.5z" fill="currentColor" stroke="none" />,
  pause: <path d="M8 5v14M16 5v14" stroke-width="3" />,
  expand: <path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" />,
  left: <path d="m15 5-7 7 7 7" />,
  right: <path d="m9 5 7 7-7 7" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  search: <><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></>,
  filter: <path d="M4 6h16M7 12h10M10 18h4" />,
  star: <path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9l-5.2 2.8 1-5.9L3.5 9.7l5.9-.8z" />,
  compare: <path d="M8 4 4 8l4 4M4 8h13M16 12l4 4-4 4M20 16H7" />,
  download: <path d="M12 3v12m-5-5 5 5 5-5M4 20h16" />,
  copy: <path d="M9 9h11v11H9zM5 15H4V4h11v1" />,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  target: <><circle cx="12" cy="12" r="7" /><path d="M12 2v5M12 17v5M2 12h5M17 12h5" /></>,
  globe: <><circle cx="12" cy="12" r="8.5" /><path d="M3.5 12h17M12 3.5c5 5 5 12 0 17M12 3.5c-5 5-5 12 0 17" /></>,
  swap: <path d="M4 8h15l-4-4M20 16H5l4 4" />,
  chevron: <path d="m6 9 6 6 6-6" />,
  list: <path d="M9 6h12M9 12h12M9 18h12M3.500 6h1M3.500 12h1M3.500 18h1" />,
  film: <path d="M3 5h18v14H3zM7.500 5v14M16.500 5v14M3 9.700h4.500M3 14.300h4.500M16.500 9.700H21M16.500 14.300H21" />,
  grid: <path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" />,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4.5 20c.8-4 3.700-6 7.500-6s6.700 2 7.500 6" /></>,
  gem: <path d="M7 4h10l4 6-9 10L3 10zM3 10h18M9 10l3 10 3-10-3-6z" />,
  flag: <path d="M6 21V4M6 4h12l-3 4 3 4H6" />,
  shield: <path d="M12 3 5 6v5c0 5 3 8 7 10 4-2 7-5 7-10V6z" />,
  nodes: <><circle cx="12" cy="5" r="2.200" /><circle cx="5" cy="13" r="2.200" /><circle cx="19" cy="13" r="2.200" /><circle cx="12" cy="20" r="2.200" /><path d="M10.500 6.700 6.500 11.300M13.500 6.700l4 4.600M6.500 14.700l4 3.800M17.500 14.700l-4 3.800" /></>,
  chart: <path d="M4 20h16M7 16v-5M12 16V5M17 16V9" />,
  external: <path d="M8 16 17 7M10 7h7v7" />,
  github: <path d="M9 21v-3.2c-3.800 1-4.600-1.700-6-2.300M15 21v-3.600c0-1-.3-1.700-.8-2.100 3-.4 5.800-1.600 5.800-6.300 0-1.300-.5-2.500-1.300-3.400.3-1 .3-2-.1-3 0 0-1.300-.2-3.600 1.300a12 12 0 0 0-6 0C6.700 2.400 5.400 2.600 5.400 2.600c-.4 1-.4 2-.1 3A5 5 0 0 0 4 9c0 4.700 2.800 5.900 5.800 6.300-.5.5-.8 1.200-.8 2.200" />,
};

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  return (
    <svg
      class={`icon icon-${name}`} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"
    >
      {PATHS[name]}
    </svg>
  );
}
