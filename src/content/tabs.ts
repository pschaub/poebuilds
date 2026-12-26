import type { IconName } from '../components/Icon';
import { pick, type Pair } from '../i18n';
import type { Tab } from '../router';

const TAB_INFO: Record<Tab, { name: Pair; icon: IconName }> = {
  Überblick: { name: ['Überblick', 'Overview'], icon: 'play' },
  Leveln: { name: ['Leveln', 'Leveling'], icon: 'flag' },
  Fertigkeiten: { name: ['Fertigkeiten', 'Skills'], icon: 'gem' },
  Ausrüstung: { name: ['Ausrüstung', 'Gear'], icon: 'shield' },
  Passivbaum: { name: ['Passivbaum', 'Passive tree'], icon: 'nodes' },
  Werte: { name: ['Werte', 'Stats'], icon: 'chart' },
  Lootfilter: { name: ['Lootfilter', 'Loot filter'], icon: 'filter' },
};

/** Reihenfolge wie beim Spielen: verstehen, loslegen, dann ausbauen. */
export const MAIN_TABS: Tab[] = ['Überblick', 'Leveln', 'Fertigkeiten', 'Ausrüstung', 'Passivbaum'];

/** Werte und Lootfilter haben eigene Adressen und stehen bei dem Bereich, zu dem sie gehören. */
const GROUPS: { main: Tab; views: [Tab, Pair][] }[] = [
  { main: 'Fertigkeiten', views: [['Fertigkeiten', ['Gemmen', 'Gems']], ['Werte', ['Schaden und Werte', 'Damage and stats']]] },
  { main: 'Ausrüstung', views: [['Ausrüstung', ['Teile', 'Items']], ['Lootfilter', ['Lootfilter', 'Loot filter']]] },
];
const groupOf = (tab: Tab) => GROUPS.find((group) => group.views.some(([name]) => name === tab));
export const mainTab = (tab: Tab): Tab => groupOf(tab)?.main ?? tab;
export const viewsOf = (tab: Tab) => groupOf(tab)?.views ?? [];

export const tabName = (tab: Tab) => pick(TAB_INFO[tab].name);
export const tabIcon = (tab: Tab) => TAB_INFO[tab].icon;
