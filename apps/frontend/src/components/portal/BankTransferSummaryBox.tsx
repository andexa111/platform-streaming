'use client';

import React, { useState } from 'react';
import { Building2, Check, Copy, Landmark } from 'lucide-react';
import { cn } from '@/lib/utils';
import { MANUAL_PAYMENT_CONFIG } from '@/lib/manual-payment-config';

export interface BankTransferSummaryBoxProps {
  variant?: 'kontributor' | 'peserta';
  amount?: number;
  amountLabel?: string;
  title?: string;
}

export function BankTransferSummaryBox({
  variant = 'kontributor',
  amount,
  amountLabel,
  title = 'Rekening Tujuan Transfer',
}: BankTransferSummaryBoxProps) {
  const [copiedField, setCopiedField] = useState<'rekening' | 'nominal' | null>(null);

  const isPeserta = variant === 'peserta';
  const accentText = isPeserta ? 'text-peserta' : 'text-brand';
  const accentBgSoft = isPeserta
    ? 'bg-sky-50/70 dark:bg-peserta/15 border-sky-200/80 dark:border-peserta/35'
    : 'bg-[#E6F0FA]/70 dark:bg-brand/15 border-sky-200/80 dark:border-brand/35';

  const hasNumericAccount = /\d{5,}/.test(MANUAL_PAYMENT_CONFIG.accountNumber);

  const handleCopy = async (field: 'rekening' | 'nominal', value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className={cn('rounded-2xl border p-4 space-y-3', accentBgSoft)}>
      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-foreground">
        <Landmark className={cn('w-4 h-4 shrink-0', accentText)} aria-hidden="true" />
        <span>{title}</span>
      </div>

      <div className="space-y-2.5 text-xs sm:text-sm">
        <div className="flex items-center justify-between gap-2">
          <span className="text-muted-foreground">Nama Bank</span>
          <span className="font-bold text-foreground">{MANUAL_PAYMENT_CONFIG.bankName}</span>
        </div>

        <div className="flex items-center justify-between gap-2">
          <span className="text-muted-foreground shrink-0">No. Rekening</span>
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-mono font-bold text-foreground truncate">
              {MANUAL_PAYMENT_CONFIG.accountNumber}
            </span>
            {hasNumericAccount && (
              <button
                type="button"
                onClick={() => handleCopy('rekening', MANUAL_PAYMENT_CONFIG.accountNumber)}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-border bg-background hover:bg-muted text-[11px] font-semibold text-foreground shrink-0 transition-colors"
              >
                {copiedField === 'rekening' ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-600" aria-hidden="true" />
                    <span>Disalin</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" aria-hidden="true" />
                    <span>Salin</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between gap-2">
          <span className="text-muted-foreground shrink-0">Atas Nama</span>
          <span className="font-semibold text-foreground text-right flex items-center gap-1.5">
            <Building2 className="w-3.5 h-3.5 text-muted-foreground shrink-0" aria-hidden="true" />
            <span>{MANUAL_PAYMENT_CONFIG.accountHolder}</span>
          </span>
        </div>
      </div>

      {amount !== undefined && amountLabel && (
        <div className="border-t border-border/70 pt-3 flex items-center justify-between gap-2">
          <div>
            <span className="text-xs font-semibold text-muted-foreground block">Nominal Transfer</span>
            <span className={cn('text-xl font-bold tabular-nums', accentText)}>{amountLabel}</span>
          </div>
          <button
            type="button"
            onClick={() => handleCopy('nominal', String(amount))}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-background hover:bg-muted text-xs font-semibold text-foreground transition-colors"
          >
            {copiedField === 'nominal' ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                <span>Disalin</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Salin Nominal</span>
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}

