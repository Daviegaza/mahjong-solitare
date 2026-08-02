// ─── Purchase Modal ───────────────────────────────────────────────────────────
// Shared purchase confirmation dialog for shop items (themes / tile sets).
// Shows the price, the player's balance, any level gate and a Buy/Cancel
// action row. The Buy button is disabled when the item cannot be afforded.

import { CurrencyBadge, Modal, PrimaryButton } from '@/components/common';

export interface PurchaseModalProps {
  open: boolean;
  /** Item name shown in the dialog title. */
  title: string;
  description?: string;
  price: { coins?: number; gems?: number };
  balanceCoins: number;
  balanceGems: number;
  requiredLevel: number;
  level: number;
  onConfirm: () => void;
  onClose: () => void;
}

export function PurchaseModal({
  open,
  title,
  description,
  price,
  balanceCoins,
  balanceGems,
  requiredLevel,
  level,
  onConfirm,
  onClose,
}: PurchaseModalProps) {
  const coinPrice = price.coins ?? 0;
  const gemPrice = price.gems ?? 0;
  const levelLocked = level < requiredLevel;
  const insufficient = coinPrice > balanceCoins || gemPrice > balanceGems;
  const canBuy = !levelLocked && !insufficient;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Buy ${title}?`}
      footer={
        <div
          style={{
            display: 'flex',
            gap: 'var(--space-3)',
            justifyContent: 'flex-end',
            width: '100%',
          }}
        >
          <PrimaryButton variant="secondary" onClick={onClose}>
            Cancel
          </PrimaryButton>
          <PrimaryButton variant="gold" onClick={onConfirm} disabled={!canBuy}>
            Buy
          </PrimaryButton>
        </div>
      }
    >
      {description && (
        <p
          style={{
            margin: '0 0 var(--space-4)',
            fontSize: 'var(--font-size-sm)',
            color: 'var(--color-text-secondary)',
          }}
        >
          {description}
        </p>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
        {coinPrice > 0 && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 'var(--space-3)',
              padding: 'var(--space-2) var(--space-3)',
              borderRadius: 'var(--radius-md)',
              background: 'rgba(0, 0, 0, 0.04)',
            }}
          >
            <CurrencyBadge type="coins" amount={coinPrice} size="sm" />
            <span
              style={{
                fontSize: 'var(--font-size-xs)',
                fontWeight: 'var(--font-weight-semibold)',
                color: balanceCoins >= coinPrice ? 'var(--color-success)' : 'var(--color-error)',
              }}
            >
              Balance: {balanceCoins.toLocaleString()}
            </span>
          </div>
        )}
        {gemPrice > 0 && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 'var(--space-3)',
              padding: 'var(--space-2) var(--space-3)',
              borderRadius: 'var(--radius-md)',
              background: 'rgba(0, 0, 0, 0.04)',
            }}
          >
            <CurrencyBadge type="gems" amount={gemPrice} size="sm" />
            <span
              style={{
                fontSize: 'var(--font-size-xs)',
                fontWeight: 'var(--font-weight-semibold)',
                color: balanceGems >= gemPrice ? 'var(--color-success)' : 'var(--color-error)',
              }}
            >
              Balance: {balanceGems.toLocaleString()}
            </span>
          </div>
        )}
      </div>

      {levelLocked ? (
        <p
          style={{
            margin: 'var(--space-4) 0 0',
            fontSize: 'var(--font-size-sm)',
            fontWeight: 'var(--font-weight-medium)',
            color: 'var(--color-warning)',
          }}
        >
          Requires level {requiredLevel} — you are level {level}.
        </p>
      ) : (
        insufficient && (
          <p
            style={{
              margin: 'var(--space-4) 0 0',
              fontSize: 'var(--font-size-sm)',
              fontWeight: 'var(--font-weight-medium)',
              color: 'var(--color-error)',
            }}
          >
            Not enough coins or gems for this purchase.
          </p>
        )
      )}
    </Modal>
  );
}
