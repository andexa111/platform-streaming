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
  variant: _variant = 'kontributor',
  amount,
  amountLabel,
  title = 'Rekening Tujuan Transfer',
}: BankTransferSummaryBoxProps) {
  const [copiedField, setCopiedField] = useState<'rekening' | 'nominal' | null>(null);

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
    <div
      className={cn(
        'rounded-2xl border border-[#1E4A7A] bg-[#0A2444] p-4 space-y-3 text-white shadow-inner',
      )}
    >
      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-white">
        <Landmark className="w-4 h-4 shrink-0 text-sky-300" aria-hidden="true" />
        <span>{title}</span>
      </div>

      <div className="space-y-2.5 text-xs sm:text-sm">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sky-100/75">Nama Bank</span>
          <span className="font-bold text-white">{MANUAL_PAYMENT_CONFIG.bankName}</span>
        </div>

        <div className="flex items-center justify-between gap-2">
          <span className="text-sky-100/75 shrink-0">No. Rekening</span>
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-mono font-bold text-white truncate">
              {MANUAL_PAYMENT_CONFIG.accountNumber}
            </span>
            {hasNumericAccount && (
              <button
                type="button"
                onClick={() => handleCopy('rekening', MANUAL_PAYMENT_CONFIG.accountNumber)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-white/20 bg-[#061830] hover:bg-[#0E315C] text-[11px] font-semibold text-white shrink-0 transition-colors"
              >
                {copiedField === 'rekening' ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-400" aria-hidden="true" />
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
          <span className="text-sky-100/75 shrink-0">Atas Nama</span>
          <span className="font-semibold text-white text-right flex items-center gap-1.5">
            <Building2 className="w-3.5 h-3.5 text-sky-300 shrink-0" aria-hidden="true" />
            <span>{MANUAL_PAYMENT_CONFIG.accountHolder}</span>
          </span>
        </div>
      </div>

      {amount !== undefined && amountLabel && (
        <div className="border-t border-white/15 pt-3 flex items-center justify-between gap-2">
          <div>
            <span className="text-xs font-semibold text-sky-100/75 block">Nominal Transfer</span>
            <span className="text-xl font-bold tabular-nums text-sky-300">{amountLabel}</span>
          </div>
          <button
            type="button"
            onClick={() => handleCopy('nominal', String(amount))}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-white/20 bg-[#061830] hover:bg-[#0E315C] text-xs font-semibold text-white transition-colors"
          >
            {copiedField === 'nominal' ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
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

