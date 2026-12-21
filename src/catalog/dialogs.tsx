import { ClipPlayer } from '../clips/ClipPlayer';
import { closeDialog, openDialog } from '../components/Dialog';
import { ExternalLink, Facts, Topic, SkillArt } from '../components/ui';
import { GEM_KINDS, GOALS } from '../content/goals';
import { buildClips } from '../content/guide';
import { ascendancyName, atlas, className, classOf, dbUrl, skillName, skillVideo, styleArt, styleName } from '../data/store';
import type { Style } from '../data/types';
import { isEnglish, pick, t } from '../i18n';
import { buildHref } from '../router';
import { CHARACTER_LEVEL, skillTip } from '../components/tips';
import { gradeText } from './ratings';

export const SkillButton = ({ id }: { id: string }) => (
  <button type="button" class="chip" onClick={() => openSkill(id)} {...skillTip(id)}>
    <SkillArt id={id} />
    {skillName(id)}
  </button>
);

export function openIntro(style: Style): void {
  openDialog(
    () => styleName(style),
    () => (
      <>
        <p><strong>{className(style.c)} · {ascendancyName(style)}.</strong> {pick(classOf(style).asc[style.a].desc)}</p>
        <ClipPlayer clips={buildClips(style)} />
        <p>{pick(style.e)}</p>
        <p class="con">{pick(style.b)}</p>
        <Facts rows={GOALS.map((goal, i) => [pick(goal), gradeText(style, i)])} />
        <h3>{t('Passende Fertigkeiten', 'Related skills')}</h3>
        <div class="chips">{style.g.map((id) => <SkillButton key={id} id={id} />)}</div>
        <p class="note">{t('Du brauchst nicht alle auf einmal.', 'You do not need all of these at once.')}</p>
        <a class="button primary" href={buildHref(style.id)} onClick={closeDialog}>{t('Zum Build', 'Open build')}</a>
      </>
    ),
  );
}

export function openSkill(id: string): void {
  openDialog(
    () => skillName(id),
    () => {
      const [, , kind, level, classes, tagsDe, tagsEn] = atlas.skills[id];
      const character = kind === 0 ? CHARACTER_LEVEL[level] : undefined;
      const related = atlas.styles.filter((style) => style.g.includes(id));
      return (
        <>
          {skillVideo(id) ? <ClipPlayer clips={[{ skill: id, src: skillVideo(id) }]} bare /> : <SkillArt id={id} class="item" />}
          {related.length > 0 ? (
            <>
              <h3>{t('Builds mit dieser Fertigkeit', 'Builds using this skill')}</h3>
              <nav class="siblings">
                {related.map((style) => (
                  <a key={style.id} href={buildHref(style.id)} data-class={style.c}>
                    <img src={styleArt(style)} alt="" width="48" height="48" />
                    <span><strong>{styleName(style)}</strong><small>{className(style.c)}</small></span>
                  </a>
                ))}
              </nav>
            </>
          ) : (
            <p class="note">{t('Kein Build auf dieser Seite nutzt sie als Hauptbestandteil.', 'No build on this site is based on it.')}</p>
          )}
          <Topic title={t('Gemme und Voraussetzungen', 'Gem and requirements')}>
            <p>
              {pick(GEM_KINDS[kind])}
              {kind < 3 && <> · {t('Gemme ab Stufe ', 'Gem level ')}{level}</>}
              {character && <> · {t('Charakter ab Stufe ', 'Character level ')}{character}</>}
            </p>
            <p class="note">{[...classes.map((c) => pick(atlas.weapons[c])), isEnglish() ? tagsEn : tagsDe].filter(Boolean).join(' · ')}</p>
            {kind >= 3 && <p class="note">{t('Sondereintrag der Spieldaten. Kann an einen Gegenstand, eine Aszendenz oder einen besonderen Fund gebunden sein.', 'Special data entry. May require an item, an ascendancy or a special drop.')}</p>}
            <ExternalLink href={dbUrl(id)}>{t('Alles Weitere auf PoE2DB', 'Full details on PoE2DB')}</ExternalLink>
          </Topic>
        </>
      );
    },
  );
}
