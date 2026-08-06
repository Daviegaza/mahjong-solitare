// ─── Purchase Modal ───────────────────────────────────────────────────────────
// Shared purchase confirmation dialog for shop items (themes / tile sets).
// Shows the price, the player's balance, any level gate and a Buy/Cancel
// action row. The Buy button is disabled when the item cannot be afforded.

import { AlertCircle, Lock, ShoppingBag } from 'lucide-react';
import { CurrencyBadge, Modal, PrimaryButton } from '@/components/common';
import styles from './PurchaseModal.module.css';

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

/** One priced line: what it costs, and whether the wallet covers it. */
function PriceRow({
  type,
  amount,
  balance,
}: {
  type: 'coins' | 'gems';
  amount: number;
  balance: number;
}) {
  const affordable = balance >= amount;
  return (
    <div className={`${styles.priceRow} ${affordable ? '' : styles.priceRowShort}`}>
      <span className={styles.priceLabel}>
        <CurrencyBadge type={type} amount={amount} size="md" />
        <span className={styles.priceCaption}>Price</span>
      </span>
      <span className={`${styles.balance} ${affordable ? styles.balanceOk : styles.balanceShort}`}>
        You have {balance.toLocaleString()}
      </span>
    </div>
  );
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
        <div className={styles.actions}>
          <PrimaryButton variant="secondary" onClick={onClose} className={styles.cancelButton}>
            Cancel
          </PrimaryButton>
          <PrimaryButton
            variant="gold"
            onClick={onConfirm}
            disabled={!canBuy}
            className={styles.buyButton}
            leftIcon={<ShoppingBag size={16} />}
          >
            {canBuy ? 'Confirm' : 'Buy'}
          </PrimaryButton>
        </div>
      }
    >
      {description && <p className={styles.description}>{description}</p>}

      <div className={styles.priceList}>
        {coinPrice > 0 && <PriceRow type="coins" amount={coinPrice} balance={balanceCoins} />}
        {gemPrice > 0 && <PriceRow type="gems" amount={gemPrice} balance={balanceGems} />}
      </div>

      {levelLocked ? (
        <p className={`${styles.notice} ${styles.noticeLocked}`}>
          <Lock size={16} className={styles.noticeIcon} aria-hidden="true" />
          Requires level {requiredLevel} — you are level {level}.
        </p>
      ) : (
        insufficient && (
          <p className={`${styles.notice} ${styles.noticeShort}`}>
            <AlertCircle size={16} className={styles.noticeIcon} aria-hidden="true" />
            Not enough coins or gems for this purchase.
          </p>
        )
      )}
    </Modal>
  );
}
