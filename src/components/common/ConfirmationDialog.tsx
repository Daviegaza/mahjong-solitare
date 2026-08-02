import type { ConfirmationDialogData } from '@/types';
import { Modal } from './Modal';
import { PrimaryButton } from './PrimaryButton';
import styles from './ConfirmationDialog.module.css';

export interface ConfirmationDialogProps {
  /** Dialog content; pass null to hide the dialog. */
  data: ConfirmationDialogData | null;
}

export function ConfirmationDialog({ data }: ConfirmationDialogProps) {
  if (data === null) {
    return null;
  }

  const { title, message, confirmLabel, cancelLabel, onConfirm, onCancel, destructive } = data;

  return (
    <Modal open onClose={onCancel} title={title}>
      <p className={styles.message}>{message}</p>
      <div className={styles.actions}>
        <PrimaryButton variant="secondary" onClick={onCancel} className={styles.action}>
          {cancelLabel}
        </PrimaryButton>
        <PrimaryButton
          variant={destructive ? 'danger' : 'primary'}
          onClick={onConfirm}
          className={styles.action}
        >
          {confirmLabel}
        </PrimaryButton>
      </div>
    </Modal>
  );
}
