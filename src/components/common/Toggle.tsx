import styles from './Toggle.module.css';

export interface ToggleProps {
  id: string;
  /** Visible label rendered next to the switch. */
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** Optional helper text shown under the label. */
  description?: string;
  disabled?: boolean;
}

/**
 * Accessible on/off switch (`role="switch"`) used for settings rows.
 * The visual knob is decorative; state is conveyed via `aria-checked`.
 */
export function Toggle({
  id,
  label,
  checked,
  onChange,
  description,
  disabled = false,
}: ToggleProps) {
  return (
    <div className={styles.row}>
      <div className={styles.text}>
        <label htmlFor={id} className={styles.label}>
          {label}
        </label>
        {description != null && <p className={styles.description}>{description}</p>}
      </div>
      <button
        type="button"
        id={id}
        role="switch"
        aria-checked={checked}
        aria-label={label}
        className={styles.switch}
        onClick={() => onChange(!checked)}
        disabled={disabled}
      >
        <span className={styles.knob} aria-hidden="true" />
      </button>
    </div>
  );
}
