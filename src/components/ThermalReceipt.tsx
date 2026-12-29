import { PAYMENT_MODE_LABELS, SHOP_INFO } from '../data/catalog';
import type { Bill } from '../db/database';
import { formatAmountPlain, formatDisplayDate, formatDisplayTime } from '../utils/format';

interface ThermalReceiptProps {
  bill: Pick<
    Bill,
    'tokenNumber' | 'dateKey' | 'createdAt' | 'items' | 'storeTotal' | 'millTotal' | 'grandTotal' | 'paymentMode' | 'customerName' | 'customerPhone'
  > | null;
}

export function ThermalReceipt({ bill }: ThermalReceiptProps) {
  if (!bill) return null;
  const pay = PAYMENT_MODE_LABELS[bill.paymentMode];

  return (
    <div className="thermal-print-only" aria-hidden="true">
      {/* Header */}
      <div style={{ textAlign: 'center', marginBottom: '6px' }}>
        <div style={{ fontSize: '14px', fontWeight: 800, letterSpacing: '0.2px' }}>
          {SHOP_INFO.nameEn}
        </div>
        <div style={{ fontSize: '12px', fontWeight: 700, marginTop: '2px' }}>
          {SHOP_INFO.nameTa}
        </div>
        <div style={{ fontSize: '10px', marginTop: '2px' }}>{SHOP_INFO.address}</div>
        <div style={{ fontSize: '10px', fontWeight: 700 }}>Ph: {SHOP_INFO.phone}</div>
        <div style={{ fontSize: '9px', marginTop: '1px' }}>{SHOP_INFO.email}</div>
      </div>

      <div style={{ borderTop: '1px dashed #000', margin: '5px 0' }} />

      {/* Meta Row */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontSize: '11px',
          fontWeight: 800,
        }}
      >
        <span style={{ fontSize: '13px' }}>Token #{bill.tokenNumber}</span>
        <span style={{ fontWeight: 600, fontSize: '10px' }}>
          {formatDisplayDate(bill.dateKey)} {formatDisplayTime(bill.createdAt)}
        </span>
      </div>

      {(bill.customerName?.trim() || bill.customerPhone?.trim()) && (
        <div style={{ fontSize: '10px', marginTop: '2px' }}>
          {bill.customerName?.trim() && <span>Cust: {bill.customerName.trim()} </span>}
          {bill.customerPhone?.trim() && <span>Ph: {bill.customerPhone.trim()}</span>}
        </div>
      )}

      <div style={{ borderTop: '1px dashed #000', margin: '5px 0' }} />

      {/* Items Table */}
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '10.5px' }}>
        <thead>
          <tr style={{ borderBottom: '1px solid #000' }}>
            <th style={{ textAlign: 'left', width: '18px', padding: '2px 0' }}>#</th>
            <th style={{ textAlign: 'left', padding: '2px 2px' }}>Tamil / English</th>
            <th style={{ textAlign: 'right', width: '44px', padding: '2px 2px' }}>Qty</th>
            <th style={{ textAlign: 'right', width: '50px', padding: '2px 0' }}>Amt (₹)</th>
          </tr>
        </thead>
        <tbody>
          {bill.items.map((item, idx) => (
            <tr key={item.id} style={{ borderBottom: '1px dotted #aaa', verticalAlign: 'top' }}>
              <td style={{ padding: '2.5px 0' }}>{idx + 1}</td>
              <td style={{ padding: '2.5px 2px' }}>
                <div style={{ fontWeight: 700, lineHeight: 1.2 }}>
                  {item.nameTa || item.nameEn}
                </div>
                {item.nameTa && item.nameEn && item.nameTa !== item.nameEn && (
                  <div style={{ fontSize: '9.5px', lineHeight: 1.15 }}>{item.nameEn}</div>
                )}
              </td>
              <td style={{ textAlign: 'right', padding: '2.5px 2px', whiteSpace: 'nowrap' }}>
                {item.qtyLabel}
              </td>
              <td
                style={{
                  textAlign: 'right',
                  padding: '2.5px 0',
                  fontWeight: 700,
                  whiteSpace: 'nowrap',
                }}
              >
                {formatAmountPlain(item.amount)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div style={{ borderTop: '1px dashed #000', margin: '5px 0' }} />

      {/* Subtotals */}
      {bill.storeTotal > 0 && bill.millTotal > 0 && (
        <div style={{ fontSize: '10px', marginBottom: '3px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>Store / மளிகை:</span>
            <span>₹{formatAmountPlain(bill.storeTotal)}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>Mill / அரவை கூலி:</span>
            <span>₹{formatAmountPlain(bill.millTotal)}</span>
          </div>
        </div>
      )}

      {/* Grand Total */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          fontSize: '15px',
          fontWeight: 900,
          borderTop: '1px solid #000',
          borderBottom: '1px solid #000',
          padding: '4px 0',
          marginTop: '2px',
        }}
      >
        <span>TOTAL / மொத்தம்</span>
        <span>₹{formatAmountPlain(bill.grandTotal)}</span>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', marginTop: '4px' }}>
        <span>Items: {bill.items.length}</span>
        <span style={{ fontWeight: 700 }}>
          Paid: {pay.en} ({pay.ta})
        </span>
      </div>

      <div style={{ borderTop: '1px dashed #000', margin: '6px 0' }} />

      {/* Footer */}
      <div style={{ textAlign: 'center', fontSize: '10.5px' }}>
        <div style={{ fontWeight: 700 }}>நன்றி! மீண்டும் வருக!</div>
        <div>Thank you! Visit again!</div>
      </div>
    </div>
  );
}
