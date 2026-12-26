import { useState } from 'preact/hooks';
import { SkillButton } from '../catalog/dialogs';
import { ClipPlayer } from '../clips/ClipPlayer';
import { Icon } from '../components/Icon';
import { ExternalLink, Topic, SkillArt } from '../components/ui';
import { dbUrl, itemSlug, skillName, skillVideo } from '../data/store';
import type { PlanSkill } from '../data/types';
import { levelText, pick, t, type Pair } from '../i18n';
import type { ViewProps } from './parts';

const GEMS: { slug: string; name: Pair; use: Pair }[] = [
  { slug: 'Uncut_Skill_Gem', name: ['Ungeschnittene Fertigkeitengemme', 'Uncut Skill Gem'], use: ['Damit lernst oder verbesserst du eine Fertigkeit.', 'Use it to learn or upgrade a skill.'] },
  { slug: 'Uncut_Support_Gem', name: ['Ungeschnittene Unterstützungsgemme', 'Uncut Support Gem'], use: ['Verstärkt oder verändert eine passende Fertigkeit.', 'Changes or improves a compatible skill.'] },
  { slug: 'Uncut_Spirit_Gem', name: ['Ungeschnittene Wille-Gemme', 'Uncut Spirit Gem'], use: ['Für dauerhafte Effekte, die Wille reservieren.', 'Grants persistent effects that reserve Spirit.'] },
];

function hint(skill: PlanSkill): string {
  if (skill.id === 'Explosive_Concoction') return t(' · aus der Aszendenz', ' · from ascendancy');
  if (skill.id === 'Bind_Spectre' || skill.id === 'Tame_Beast') return t(' · Ziel im Spiel wählen', ' · pick target in game');
  return skill.quality ? ` · ${skill.quality}${t(' % Qualität', '% quality')}` : '';
}

export function Skills({ style, plan }: ViewProps) {
  const [chosen, setChosen] = useState<string>();
  const withClip = plan.skills.filter((skill) => skillVideo(skill.id));
  const shown = withClip.find((skill) => skill.id === chosen) ?? withClip.find((skill) => skill.main) ?? withClip[0];
  return (
    <div class="columns skill-columns">
      <section>
        <ol class="skills">
          {plan.skills.map((skill) => (
            <li key={skill.id} class={skill.main ? 'main' : ''}>
              <SkillArt id={skill.id} />
              <div>
                <div class="skill-head">
                  <ExternalLink href={dbUrl(skill.id)}>{skillName(skill.id)}</ExternalLink>
                  {skill.main && <span class="badge">{t('Hauptfertigkeit', 'Main skill')}</span>}
                  <small>{t('Gemme ', 'Gem ')}{levelText(skill.level)}{hint(skill)}</small>
                </div>
                {skill.inset && (
                  <div class="chips">
                    <b>{t('Hier einsetzen', 'Socket here')}</b>
                    {skill.inset.map((id) => <SkillButton key={id} id={id} />)}
                  </div>
                )}
                {skill.supports && (
                  <div class="supports">
                    <small>{skill.supports.length} {skill.supports.length === 1 ? t('Unterstützung', 'support') : t('Unterstützungen', 'supports')}</small>
                    <div class="chips">{skill.supports.map((name) => <SkillButton key={name} id={itemSlug(name)} />)}</div>
                  </div>
                )}
              </div>
              {skillVideo(skill.id) && (
                <button type="button" class="icon-button" aria-label={`Clip · ${skillName(skill.id)}`} aria-pressed={skill === shown} onClick={() => setChosen(skill.id)}>
                  <Icon name="play" />
                </button>
              )}
            </li>
          ))}
        </ol>
        {plan.later && (
          <>
            <p class="note">{t('Erst mit mehr freiem Willen oder Attributen ergänzen:', 'Add once you have spare Spirit or attributes:')}</p>
            <div class="chips">{plan.later.map((id) => <SkillButton key={id} id={id} />)}</div>
          </>
        )}
      </section>
      <aside>
        {shown && <ClipPlayer clips={[{ skill: shown.id, src: skillVideo(shown.id) }]} />}
        <Topic title={t('Welche Gemme brauche ich dafür?', 'Which gem do I need?')}>
          {GEMS.map((gem) => (
            <p key={gem.slug}>
              <ExternalLink href={dbUrl(gem.slug)}>{pick(gem.name)}</ExternalLink>
              <br />
              {pick(gem.use)}
            </p>
          ))}
          <p class="note">{t('Gemmenstufe und Charakterstufe sind verschieden. Die Zahlen gelten vor Ausrüstungsboni.', 'Gem level and character level differ. Numbers are shown before gear bonuses.')}</p>
          <p class="note">{t('Setze die Unterstützungen von links nach rechts ein, sobald Fassungen frei sind und Mana, Wille und Attribute reichen.', 'Add supports from left to right as sockets open and your mana, Spirit and attributes allow.')}</p>
        </Topic>
        <Topic title={t('Alle verwandten Fertigkeiten', 'All related skills')}>
          <div class="chips">{style.g.map((id) => <SkillButton key={id} id={id} />)}</div>
        </Topic>
      </aside>
    </div>
  );
}
