/**
 * Firefox and Safari can not animate a dialog that is already closed, so play the animation first (`.ui-dialog` in
 * styles.css). The caller closes the dialog afterwards.
 */
export async function fadeOutDialog(dialog: HTMLDialogElement): Promise<void> {
  dialog.dataset['closing'] = '';
  const transitions = dialog
    .getAnimations({ subtree: true })
    // Not the loading spinner, which never ends
    .filter((animation) => animation instanceof CSSTransition);
  await Promise.allSettled(transitions.map((transition) => transition.finished));
}
