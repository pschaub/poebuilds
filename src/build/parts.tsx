import { useState } from 'preact/hooks';
import { Icon } from '../components/Icon';
import { openDialog } from '../components/Dialog';
import { ExternalLink, Topic } from '../components/ui';
import { POB_VERSION } from '../content/version';
import { planLevels, styleName } from '../data/store';
import type { BuildFile, Plan, Style } from '../data/types';
import { levelText, t } from '../i18n';

export interface ViewProps {
  style: Style;
  file: BuildFile;
  plan: Plan;
}

function CopyCode({ plan }: { plan: Plan }) {
  const [state, setState] = useState<'idle' | 'copied' | 'manual'>('idle');
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(plan.code);
      setState('copied');
    } catch {
      setState('manual');
    }
  };
  return (
    <>
      <button type="button" class="button primary" onClick={copy}>
        <Icon name={state === 'copied' ? 'check' : 'copy'} />
        {state === 'copied' ? t('Kopiert', 'Copied') : t('PoB-Code kopieren', 'Copy PoB code')}
      </button>
      {state === 'manual' && (
        <textarea
          class="code" readOnly value={plan.code} aria-label={t('PoB-Code', 'PoB code')}
          ref={(el) => { el?.focus(); el?.select(); }}
        />
      )}
    </>
  );
}

/** Import in Path of Building 2: Code für die Zwischenablage oder Datei. */
function PobRow({ style, plan }: { style: Style; plan: Plan }) {
  return (
    <div class="pob-row">
      <strong>{levelText(plan.level)}</strong>
      <CopyCode plan={plan} />
      <a class="button" href={`builds/${plan.xml}`} download={`${styleName(style)}-${plan.level}.xml`}>
        <Icon name="download" /> XML
      </a>
    </div>
  );
}

export const POB_RELEASE = `https://github.com/PathOfBuildingCommunity/PathOfBuilding-PoE2/releases/tag/v${POB_VERSION}`;

export function openPob(style: Style, file: BuildFile, level: number): void {
  const others = planLevels(file).filter((n) => n !== level);
  openDialog(
    () => `${styleName(style)} · PoB 2`,
    () => (
      <>
        <p>{t('Kopiere den Code und füge ihn in Path of Building 2 unter „Import/Export Build“ ein.', 'Copy the code and paste it under “Import/Export Build” in Path of Building 2.')}</p>
        <PobRow style={style} plan={file.plans[level]} />
        {others.length > 0 && (
          <Topic title={t('Andere Charakterstufen', 'Other character levels')}>
            {others.map((n) => <PobRow key={n} style={style} plan={file.plans[n]} />)}
          </Topic>
        )}
        <p class="note">{t('Alternativ die XML im Builds-Ordner von PoB2 speichern. Die Ausrüstung ist ein Beispiel.', 'Or save the XML in PoB2’s Builds folder. Items are examples.')}</p>
        <p class="links">
          <ExternalLink href={POB_RELEASE}>PoB2 {POB_VERSION}</ExternalLink>
        </p>
      </>
    ),
  );
}
