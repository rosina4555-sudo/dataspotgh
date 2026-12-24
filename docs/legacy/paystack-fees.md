# Paystack fee — archived for later

Removed from active checkout and API charging on 2026-12-24 because fees are not being added to customers right now.

## Backend PHP class (`App\Payments\PaystackFee`)

```php
<?php

declare(strict_types=1);

namespace App\Payments;

/**
 * Paystack Ghana local transaction fee: 1.95%.
 *
 * The customer pays the fee on top of the price so the business keeps the
 * full price. The total is rounded up to the next pesewa:
 * total = ceil(price / (1 - 0.0195)).
 */
final class PaystackFee
{
    public const RATE_PERCENT = 1.95;

    /** 1 - 0.0195 = 0.9805 = 9805 / 10000. */
    private const NET_FACTOR = 9805;
    private const SCALE = 10000;

    public static function total(int $amountPesewas): int
    {
        if ($amountPesewas <= 0) {
            return 0;
        }

        return intdiv($amountPesewas * self::SCALE + self::NET_FACTOR - 1, self::NET_FACTOR);
    }

    public static function fee(int $amountPesewas): int
    {
        return self::total($amountPesewas) - max(0, $amountPesewas);
    }
}
```

Previously used by:

- `PaymentService::start()` — added the fee to Paystack initialize amount and transaction amount; `applyResult()` compared against the transaction amount.
- `WalletService::startTopup()` / `applyTopupResult()` / `presentTopup()` — added fee to top-up initialize/verify and returned fee/total fields.

## Frontend helper (`src/lib/fees.js`)

```js
// Paystack Ghana local transaction fee. Must match App\Payments\PaystackFee on the API.
export const PAYSTACK_FEE_PERCENT = 1.95

// 1 - 0.0195 = 0.9805 = 9805 / 10000.
// total = ceil(price / 0.9805) so the business keeps the full price.
export function paystackFee(basePesewas) {
  const base = Math.max(0, Math.round(Number(basePesewas) || 0))
  if (base === 0) return { feePesewas: 0, totalPesewas: 0 }
  const totalPesewas = Math.ceil((base * 10000) / 9805)
  return { feePesewas: totalPesewas - base, totalPesewas }
}

export function paymentTotals(amountCedis, paymentMethod = 'paystack') {
  const basePesewas = Math.max(0, Math.round((Number(amountCedis) || 0) * 100))
  if (paymentMethod === 'wallet') {
    return {
      basePesewas,
      feePesewas: 0,
      totalPesewas: basePesewas,
      base: basePesewas / 100,
      fee: 0,
      total: basePesewas / 100,
    }
  }
  const { feePesewas, totalPesewas } = paystackFee(basePesewas)
  return {
    basePesewas,
    feePesewas,
    totalPesewas,
    base: basePesewas / 100,
    fee: feePesewas / 100,
    total: totalPesewas / 100,
  }
}
```

Previously used by `BundleShop.vue`, `StoreView.vue`, `dashboard/BuyDataView.vue`, and `dashboard/WalletView.vue` to display and calculate fee/total.

## Restore notes

- Restore `PaystackFee.php` to `src/Payments/PaystackFee.php` and `fees.js` to `src/lib/fees.js`.
- Reapply fee to `PaymentService::start()` / `applyResult()` and `WalletService::startTopup()` / `applyTopupResult()` / `presentTopup()`.
- Restore fee/total displays and pay buttons in the four frontend files above.
- Keep amount mismatch checks compatible with old price-only and fee-inclusive attempts during rollout.
