import { Icon } from '../components/Icon';
import { ItemArt, Topic } from '../components/ui';
import { SkillButton } from '../catalog/dialogs';
import { roadFor, weaponTip } from '../content/guide';
import { guides } from '../content/guides';
import { ascendancyName, className, itemName } from '../data/store';
import { pick, t, type Pair } from '../i18n';
import { finishedSteps, toggle } from '../prefs';
import { buildHref } from '../router';
import type { ViewProps } from './parts';

const BASICS: { q: Pair; a: Pair }[] = [
  {
    q: ['Wie lerne ich eine Fertigkeit?', 'How do I learn a skill?'],
    a: ['Klicke mit der rechten Maustaste auf eine ungeschnittene Fertigkeitengemme. Wähle die Fertigkeit, schneide die Gemme und weise ihr eine Taste zu.', 'Right-click an Uncut Skill Gem, search the name, cut the gem, then assign the skill to a button.'],
  },
  {
    q: ['Was sind Passivpunkte?', 'What are passive points?'],
    a: ['Beim Aufstieg bekommst du Punkte. Öffne den Passivbaum und folge den verbundenen Punkten ab dem Start. Zusätzliche Questpunkte kannst du auf demselben Weg vergeben.', 'Each level grants a point. Open the passive tree and follow the connected nodes from the start. Spend extra quest points on the same path.'],
  },
  {
    q: ['Was ist ein Gegenstandsfilter?', 'What is a loot filter?'],
    a: ['Er markiert passende Funde am Boden und blendet weniger wichtige Beute aus. Du kannst ihn jederzeit ausschalten.', 'It highlights useful drops and hides some low-value loot. Turn it off whenever you like.'],
  },
];

const STAGE_NOTES: Record<number, Pair> = {
  30: ['Anfang Akt 3 mit −20 % Elementarwiderstand. Hol auf den nächsten Ausrüstungsteilen Widerstände nach.', 'At the start of Act 3, you have a −20% penalty to elemental resistances. Look for resistances on your next gear upgrades.'],
  60: ['Nach Akt 4 mit −40 % Elementarwiderstand. Ergänze für Karten als Nächstes Chaoswiderstand und Leben.', 'After Act 4, you have a −40% penalty to elemental resistances. Add chaos resistance and life next to get ready for maps.'],
};

export function Road({ style, file }: ViewProps) {
  const steps = roadFor(style, file);
  const guide = guides[style.id];
  const start = Object.values(file.plans).sort((a, b) => a.level - b.level)[0];
  const weapon = start.gear.find((g) => g.slot === 'Weapon 1')!;
  const done = finishedSteps.value;
  const next = steps.findIndex((_, i) => !done.includes(`${style.id}:${i}`));
  const finished = steps.filter((_, i) => done.includes(`${style.id}:${i}`)).length;

  return (
    <div class="columns road-columns">
      <section>
        <div class="section-head">
          <h2>{t('Dein Weg ab Stufe 1', 'Your path from level 1')}</h2>
          <span class="note">{finished} / {steps.length} {t('erledigt', 'done')}</span>
        </div>
        <ol class="road">
          {steps.map((step, i) => {
            const key = `${style.id}:${i}`;
            const checked = done.includes(key);
            return (
              <li key={key} class={checked ? 'done' : i === next ? 'up-next' : ''}>
                <button
                  type="button" class="road-check" aria-pressed={checked}
                  aria-label={`${i + 1} · ${step.title} · ${t('Erledigt', 'Done')}`} onClick={() => toggle(finishedSteps, key)}
                >
                  {checked ? <Icon name="check" /> : i + 1}
                </button>
                <div class="step">
                  <h3 data-next={t('Als Nächstes', 'Up next')}>{step.title}</h3>
                  <p>{step.text}</p>
                  {step.skills.length > 0 && <div class="chips">{step.skills.map((id) => <SkillButton key={id} id={id} />)}</div>}
                  {step.plan !== undefined && (
                    <>
                      {STAGE_NOTES[step.plan] && <p class="note">{pick(STAGE_NOTES[step.plan])}</p>}
                      <p class="links">
                        <a class="link" href={buildHref(style.id, 'Fertigkeiten', step.plan)}>{t('Fertigkeiten', 'Skills')}</a>
                        <a class="link" href={buildHref(style.id, 'Ausrüstung', step.plan)}>{t('Ausrüstung', 'Gear')}</a>
                        <a class="link" href={buildHref(style.id, 'Passivbaum', step.plan)}>{t('Passivbaum', 'Tree')}</a>
                      </p>
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
        {guide?.form && <p class="note">{t('Mindeststufen. Du brauchst jeweils die passende ungeschnittene Gemme und die Attribute.', 'These are minimum levels. You also need the right uncut gem and enough of each required attribute.')}</p>}
      </section>
      <aside class="panel">
        <div class="row">
          <ItemArt name={weapon.base} class="item" />
          <div>
            <strong>{t('Erstelle: ', 'Create: ')}{className(style.c)}</strong>
            <small>{t('Später ', 'Later ')}{ascendancyName(style)}</small>
            {start.level < 90 && <small>{t('Erste Waffe: ', 'First weapon: ')}{itemName(weapon.base)}</small>}
          </div>
        </div>
        <div>
          <Topic title={t('Welche Waffe suche ich?', 'Which weapon should I look for?')}>
            <p>{weaponTip(style, file)}</p>
            <p>{t('Wenn etwas fehlt, behalte die vorige Fertigkeit oder Waffe.', 'If something is missing, keep your previous skill or weapon.')}</p>
          </Topic>
          <Topic title={t('Wann wähle ich die Aszendenz?', 'When do I pick my ascendancy?')}>
            <p>{t('Nach der ersten Prüfung. Für den Einstieg brauchst du weder Handel noch PoB.', 'After the first trial. No trading or PoB needed to start.')}</p>
            {guide?.ascendancy && <p>{pick(guide.ascendancy)}</p>}
          </Topic>
          {[...(guide?.faq ?? []), ...BASICS].map(({ q, a }) => (
            <Topic key={q[0]} title={pick(q)}><p>{pick(a)}</p></Topic>
          ))}
        </div>
      </aside>
    </div>
  );
}
