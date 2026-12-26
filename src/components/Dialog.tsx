import { signal } from '@preact/signals';
import type { ComponentChildren } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import { syncPlayers } from '../clips/stage';
import { route } from '../router';
import { t } from '../i18n';
import { Icon } from './Icon';

interface DialogContent {
  /** Als Funktionen, damit ein Sprachwechsel den offenen Dialog aktualisiert */
  title: () => string;
  body: () => ComponentChildren;
}

const content = signal<DialogContent | null>(null);

export const openDialog = (title: () => string, body: () => ComponentChildren) => {
  content.value = { title, body };
};
export const closeDialog = () => {
  content.value = null;
};

export function DialogHost() {
  const ref = useRef<HTMLDialogElement>(null);
  const current = content.value;
  const address = route.value;

  useEffect(closeDialog, [address]);
  useEffect(() => {
    const dialog = ref.current!;
    if (current && !dialog.open) dialog.showModal();
    if (!current && dialog.open) dialog.close();
    dialog.scrollTop = 0;
    syncPlayers();
  }, [current]);

  return (
    <dialog
      ref={ref}
      aria-labelledby="dialog-title"
      onClose={closeDialog}
      onClick={(e) => e.target === ref.current && closeDialog()}
    >
      {current && (
        <div class="dialog">
          <header>
            <h2 id="dialog-title">{current.title()}</h2>
            <button type="button" class="icon-button" aria-label={t('Schließen', 'Close')} onClick={closeDialog}>
              <Icon name="close" />
            </button>
          </header>
          {current.body()}
        </div>
      )}
    </dialog>
  );
}
