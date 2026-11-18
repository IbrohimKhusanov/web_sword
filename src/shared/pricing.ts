export interface CatalogProductSnapshotSource {
  id: number;
  sku: string;
  name: string;
  priceUzs: number;
  inStock: boolean;
  isActive: boolean;
}

export interface RequestedOrderLine {
  productId: number;
  quantity: number;
}

export interface CalculatedOrderLine {
  productId: number;
  productSkuSnapshot: string;
  productNameSnapshot: string;
  unitPriceUzsSnapshot: number;
  quantity: number;
  lineTotalUzs: number;
}

export interface OrderCalculationResult {
  lines: CalculatedOrderLine[];
  subtotalUzs: number;
  totalUzs: number;
}

export class OrderPricingError extends Error {
  code: 'PRODUCT_NOT_FOUND' | 'PRODUCT_UNAVAILABLE' | 'INVALID_QUANTITY';
  constructor(
    code: 'PRODUCT_NOT_FOUND' | 'PRODUCT_UNAVAILABLE' | 'INVALID_QUANTITY',
    message: string
  ) {
    super(message);
    this.code = code;
  }
}

/**
 * Server-authoritative UZS order calculation.
 * Never trusts client-submitted prices or totals.
 */
export function calculateOrderTotals(
  requestedItems: RequestedOrderLine[],
  catalogMap: Map<number, CatalogProductSnapshotSource>
): OrderCalculationResult {
  // Merge duplicate productIds cleanly
  const merged = new Map<number, number>();
  for (const item of requestedItems) {
    if (!Number.isInteger(item.quantity) || item.quantity < 1) {
      throw new OrderPricingError('INVALID_QUANTITY', 'Quantity must be a positive integer.');
    }
    merged.set(item.productId, (merged.get(item.productId) ?? 0) + item.quantity);
  }

  const lines: CalculatedOrderLine[] = [];
  let subtotalUzs = 0;

  for (const [productId, quantity] of merged.entries()) {
    const product = catalogMap.get(productId);
    if (!product) {
      throw new OrderPricingError('PRODUCT_NOT_FOUND', `Product #${productId} not found.`);
    }
    if (!product.isActive || !product.inStock) {
      throw new OrderPricingError(
        'PRODUCT_UNAVAILABLE',
        `Product "${product.name}" is currently unavailable.`
      );
    }
    const unitPrice = Math.round(product.priceUzs);
    const lineTotal = unitPrice * quantity;
    subtotalUzs += lineTotal;

    lines.push({
      productId: product.id,
      productSkuSnapshot: product.sku,
      productNameSnapshot: product.name,
      unitPriceUzsSnapshot: unitPrice,
      quantity,
      lineTotalUzs: lineTotal,
    });
  }

  return {
    lines,
    subtotalUzs,
    totalUzs: subtotalUzs,
  };
}
