import { GEM_KINDS } from '../content/goals';
import { itemLines } from '../content/itemText';
import { atlas, itemName, items, skillName, skillVideo } from '../data/store';
import type { Gear } from '../data/types';
import { isEnglish, pick, t } from '../i18n';
import { withTip } from './Tip';
import { ItemArt, SkillArt } from './ui';

/** Charakterstufe, ab der eine ungeschnittene Gemme dieser Stufe nutzbar ist. */
export const CHARACTER_LEVEL: Record<number, number> = { 1: 1, 3: 6, 5: 14, 7: 22, 9: 31, 11: 41, 13: 52 };

function SkillTip({ id }: { id: string }) {
  const [, , kind, level, , tagsDe, tagsEn] = atlas.skills[id];
  const character = kind === 0 ? CHARACTER_LEVEL[level] : undefined;
  const video = skillVideo(id);
  return (
    <>
      {video && <video src={video} poster={atlas.skills[id][7]} autoPlay muted loop playsInline />}
      <header>
        {!video && <SkillArt id={id} />}
        <strong>{skillName(id)}</strong>
      </header>
      <p>{isEnglish() ? tagsEn : tagsDe}</p>
      <small>
        {pick(GEM_KINDS[kind])}
        {character && <> · {t('ab Stufe ', 'from level ')}{character}</>}
      </small>
    </>
  );
}

function GearTip({ gear }: { gear: Gear }) {
  const lines = itemLines(gear, isEnglish() ? undefined : items);
  return (
    <>
      <header>
        <ItemArt name={gear.base} />
        <strong>{itemName(gear.base)}</strong>
      </header>
      {lines.length > 0 && <ul>{lines.map((line, i) => <li key={i}>{line}</li>)}</ul>}
    </>
  );
}

export const skillTip = (id: string) => withTip(() => <SkillTip id={id} />);
export const gearTip = (gear: Gear) => withTip(() => <GearTip gear={gear} />);
