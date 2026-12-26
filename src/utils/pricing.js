import { getDiscountedAmount } from './currency.js';

export const discounts = new Map([
  ['CRIB10', { type: 'percentage', value: 10 }],
  ['FREESHIP', { freeShipping: true }],
  ['ARACHNID', { type: 'fixed', value: 500 }],
]);

export function quote(subtotal, code, speed = 'standard') {
  const discount = discounts.get(code);
  const discountAmount = getDiscountedAmount(subtotal, discount);
  const shippingCost =
    (subtotal >= 2500 || discount?.freeShipping ? 0 : 199) + (speed === 'express' ? 299 : 0);
  const tax = Math.round((subtotal - discountAmount) * 0.05);
  const codFee = 99;
  return {
    subtotal,
    discountAmount,
    shippingCost,
    codFee,
    tax,
    total: subtotal - discountAmount + shippingCost + tax + codFee,
  };
}
