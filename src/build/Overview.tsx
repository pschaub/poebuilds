import { useState } from 'preact/hooks';
import { ClipPlayer, clipTitle } from '../clips/ClipPlayer';
import { Icon } from '../components/Icon';
import { gearTip, skillTip } from '../components/tips';
import { ExternalLink, ItemArt, SkillArt } from '../components/ui';
import { buildClips, comboFor, tipFor } from '../content/guide';
import { guides } from '../content/guides';
import { ascendancyName, itemName, mainSkill, skillName, styleArt } from '../data/store';
import { pick, t } from '../i18n';
import { buildHref } from '../router';
import type { ViewProps } from './parts';
import { defaultSkill, enemyName, overviewTiles, usualEnemy } from './values';

const HUB_SLOTS = ['Weapon 1', 'Helmet', 'Body Armour', 'Gloves', 'Boots'];

export function Overview({ style, file, plan }: ViewProps) {
  const [index, setIndex] = useState(0);
  const clips = buildClips(style);
  const combo = comboFor(style);
  const tip = tipFor(style, file);
  const video = guides[style.id]?.video;
  const skill = defaultSkill(plan);
  const tiles = overviewTiles(plan);
  const weapon = plan.gear.find((g) => g.slot === 'Weapon 1') ?? plan.gear[0];

  return (
    <>
      <div class="overview">
        <ClipPlayer clips={clips} index={index} onIndex={setIndex} />
        <div class="how">
          {combo.length > 0 && (
            <>
              <h2>{t('So spielst du', 'How to play')}</h2>
              <ol class="combo">
                {combo.map(({ skill: id, text }, i) => {
                  const clip = clips.findIndex((c) => c.skill === id);
                  const body = (
                    <>
                      {id ? <SkillArt id={id} /> : <span class="combo-number">{i + 1}</span>}
                      <span>
                        <strong>{text}</strong>
                        {id && <small>{skillName(id)}</small>}
                      </span>
                    </>
                  );
                  return (
                    <li key={text}>
                      {clip >= 0 ? (
                        <button type="button" aria-pressed={clip === index} onClick={() => setIndex(clip)}>{body}</button>
                      ) : (
                        <div>{body}</div>
                      )}
                    </li>
                  );
                })}
              </ol>
            </>
          )}
          {!combo.length && clips.length > 1 && (
            <>
              <h2>{t('Clips aus dem Spiel', 'Gameplay clips')}</h2>
              <div class="clip-list">
                {clips.map((clip, i) => (
                  <button type="button" key={i} aria-pressed={i === index} onClick={() => setIndex(i)}>
                    <SkillArt id={clip.skill} />
                    {clipTitle(clip)}
                  </button>
                ))}
              </div>
            </>
          )}
          <p class="callout">{tip}</p>
          {file.tips && (
            <p class="callout boss">
              <strong>{t('Beim Boss', 'Boss tip')}</strong> {pick(file.tips.boss)}
            </p>
          )}
          {video && (
            <p class="note">
              <ExternalLink href={`https://www.youtube.com/watch?v=${video.id}&t=${video.start}s`}>
                {pick(video.title)}
              </ExternalLink>{' '}
              {t('Spielbeispiel, Ausrüstung kann abweichen.', 'Example only, gear may differ.')}
            </p>
          )}
        </div>
      </div>
      <h2>{t('Dein Build auf Stufe ', 'Your build at level ')}{plan.level}</h2>
      <div class="hub">
        <a href={buildHref(style.id, 'Fertigkeiten', plan.level)}>
          <strong><Icon name="gem" /> {t('Fertigkeiten', 'Skills')}</strong>
          <span class="hub-icons">{plan.skills.slice(0, 5).map((s) => <span key={s.id} {...skillTip(s.id)}><SkillArt id={s.id} /></span>)}</span>
          <small>{t('Haupt: ', 'Main: ')}{skillName(mainSkill(plan).id)}</small>
        </a>
        <a href={buildHref(style.id, 'Ausrüstung', plan.level)}>
          <strong><Icon name="shield" /> {t('Ausrüstung', 'Gear')}</strong>
          <span class="hub-icons">{plan.gear.filter((g) => HUB_SLOTS.includes(g.slot)).map((g) => <span key={g.slot} {...gearTip(g)}><ItemArt name={g.base} /></span>)}</span>
          <small>{itemName(weapon.base)}</small>
        </a>
        <a class="hub-tree" href={buildHref(style.id, 'Passivbaum', plan.level)}>
          <img src={styleArt(style)} alt="" loading="lazy" width="160" height="160" />
          <strong><Icon name="nodes" /> {t('Passivbaum', 'Passive tree')}</strong>
          <span class="hub-number">{plan.seq?.length ?? 0} <small>{t('Punkte', 'points')}</small></span>
          <small>{plan.ascendancy ? ascendancyName(style) : t('Noch ohne Aszendenz', 'No ascendancy yet')}</small>
        </a>
        <a href={buildHref(style.id, 'Werte', plan.level)}>
          <strong><Icon name="chart" /> {t('Werte', 'Stats')}</strong>
          <span class="hub-number">{tiles[0][1]} <small>{tiles[0][0]}</small></span>
          <small>{tiles[1][1]} {tiles[1][0]} · {tiles[2][1]} {tiles[2][0]}</small>
        </a>
      </div>
      <p class="note">
        PoB2 · {skillName(skill.id)} · {enemyName(usualEnemy(skill))}
      </p>
    </>
  );
}
