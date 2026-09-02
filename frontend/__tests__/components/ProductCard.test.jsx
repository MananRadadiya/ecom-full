/**
 * Component tests for ProductCard
 *
 * Covers: product name/price rendering, discount badge, out-of-stock state,
 * Add to Cart button interaction, wishlist toggle, organic/featured tag,
 * variant chip rendering, and accessibility (aria-label, article role).
 *
 * Heavy router/image/cart dependencies are mocked so tests run without Next.js.
 */

import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';

// ── Mock Next.js modules ───────────────────────────────────────────────────
jest.mock('next/image', () => ({
  __esModule: true,
  default: ({ alt, src, ...rest }) => <img alt={alt} src={src} {...rest} />,
}));
jest.mock('next/link', () => ({
  __esModule: true,
  default: ({ children, href }) => <a href={href}>{children}</a>,
}));
const mockPush = jest.fn();
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
}));

// ── Mock useCart hook ──────────────────────────────────────────────────────
const mockGetItemQuantity = jest.fn().mockReturnValue(0);
const mockUpdateItemByVariant = jest.fn().mockResolvedValue(undefined);
jest.mock('@/hooks/useCart', () => ({
  useCart: () => ({
    getItemQuantity: mockGetItemQuantity,
    updateItemByVariant: mockUpdateItemByVariant,
  }),
}));

// ── Mock VariantSelectModal (not under test here) ──────────────────────────
jest.mock('@/components/ui/VariantSelectModal', () => ({
  __esModule: true,
  default: ({ isOpen }) => isOpen ? <div data-testid="variant-modal" /> : null,
}));

import ProductCard from '@/components/ui/ProductCard';

// ─── Helpers ───────────────────────────────────────────────────────────────

function makeProduct(overrides = {}) {
  return {
    id: 1,
    name: 'Fresh Whole Milk',
    slug: 'fresh-whole-milk',
    price: 60,
    mrp: 80,
    stock: 50,
    stockStatus: 'in_stock',
    thumbnail: 'https://example.com/milk.jpg',
    averageRating: 4.5,
    totalReviews: 120,
    hasVariants: false,
    variantCount: 0,
    variantSummaries: [],
    defaultVariant: { id: 10, price: 60, mrp: 80, stock: 50 },
    brand: { name: 'DairyBest' },
    isOrganic: false,
    isFeatured: false,
    ...overrides,
  };
}

// ───────────────────────────────────────────────────────────────────────────

describe('ProductCard', () => {
  afterEach(() => {
    jest.clearAllMocks();
    mockGetItemQuantity.mockReturnValue(0);
  });

  // ─── Basic rendering ─────────────────────────────────────────────────────

  it('renders the product name', () => {
    render(<ProductCard product={makeProduct()} />);
    expect(screen.getByText('Fresh Whole Milk')).toBeInTheDocument();
  });

  it('renders the selling price', () => {
    render(<ProductCard product={makeProduct({ price: 60 })} />);
    expect(screen.getByText(/₹60/)).toBeInTheDocument();
  });

  it('renders the MRP when it differs from price', () => {
    render(<ProductCard product={makeProduct({ price: 60, mrp: 80 })} />);
    expect(screen.getByText(/₹80/)).toBeInTheDocument();
  });

  it('renders a discount badge when mrp > price', () => {
    render(<ProductCard product={makeProduct({ price: 60, mrp: 80 })} />);
    // 25% off
    expect(screen.getByText(/25%\s*off/i)).toBeInTheDocument();
  });

  it('does NOT render discount badge when price === mrp', () => {
    render(
      <ProductCard
        product={makeProduct({
          price: 80,
          mrp: 80,
          // Also override the defaultVariant — the card derives pricing from variant
          defaultVariant: { id: 10, price: 80, mrp: 80, stock: 50 },
        })}
      />
    );
    expect(screen.queryByText(/off/i)).not.toBeInTheDocument();
  });

  // ─── Brand display ────────────────────────────────────────────────────────

  it('renders the brand name', () => {
    render(<ProductCard product={makeProduct({ brand: { name: 'DairyBest' } })} />);
    expect(screen.getByText('DairyBest')).toBeInTheDocument();
  });

  // ─── Stock status ─────────────────────────────────────────────────────────

  it('shows Out of Stock when stockStatus is out_of_stock', () => {
    render(
      <ProductCard
        product={makeProduct({ stockStatus: 'out_of_stock', stock: 0 })}
      />
    );
    expect(screen.getByText(/out of stock/i)).toBeInTheDocument();
  });

  it('disables Add to Cart button when out of stock', () => {
    render(
      <ProductCard
        product={makeProduct({ stockStatus: 'out_of_stock', stock: 0 })}
        onAdd={jest.fn()}
      />
    );
    // The add button or its container should not trigger action
    const addButton = screen.queryByRole('button', { name: /add/i });
    // Button may be rendered but disabled or visually replaced by OOS text
    if (addButton) {
      expect(addButton).toBeDisabled();
    } else {
      expect(screen.getByText(/out of stock/i)).toBeInTheDocument();
    }
  });

  // ─── Add to cart ──────────────────────────────────────────────────────────

  it('calls onAdd when Add to Cart button is clicked', async () => {
    const onAdd = jest.fn().mockResolvedValue(true);
    render(
      <ProductCard
        product={makeProduct()}
        onAdd={onAdd}
      />
    );

    const addButton = screen.getByRole('button', { name: /add/i });
    fireEvent.click(addButton);

    await waitFor(() => {
      expect(onAdd).toHaveBeenCalledTimes(1);
      expect(onAdd).toHaveBeenCalledWith(
        expect.objectContaining({ id: 1, name: 'Fresh Whole Milk' }),
        expect.anything()
      );
    });
  });

  // ─── Quantity control (in-cart state) ────────────────────────────────────

  it('shows quantity controls when item is already in cart', () => {
    mockGetItemQuantity.mockReturnValue(2);
    render(
      <ProductCard
        product={makeProduct()}
        cartQty={2}
        onSetQty={jest.fn()}
      />
    );

    expect(screen.getByLabelText(/decrease quantity/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/increase quantity/i)).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();
  });

  it('calls updateItemByVariant when + button is clicked on in-cart item', async () => {
    mockGetItemQuantity.mockReturnValue(3);

    render(
      <ProductCard
        product={makeProduct()}
        cartQty={3}
        onSetQty={jest.fn()}
      />
    );

    fireEvent.click(screen.getByLabelText(/increase quantity/i));

    await waitFor(() => {
      // ProductCard uses updateItemByVariant (from useCart hook) when variant is present
      expect(mockUpdateItemByVariant).toHaveBeenCalledWith(
        1,   // product.id
        10,  // variant.id (defaultVariant.id)
        4    // quantity + 1
      );
    });
  });

  // ─── Wishlist ─────────────────────────────────────────────────────────────

  it('calls onToggleWishlist when wishlist button is clicked', () => {
    const onToggleWishlist = jest.fn();
    render(
      <ProductCard
        product={makeProduct()}
        onToggleWishlist={onToggleWishlist}
        saved={false}
      />
    );

    const wishlistBtn = screen.getByRole('button', { name: /wishlist|save|heart/i });
    fireEvent.click(wishlistBtn);

    expect(onToggleWishlist).toHaveBeenCalledTimes(1);
    expect(onToggleWishlist).toHaveBeenCalledWith(
      expect.objectContaining({ id: 1 })
    );
  });

  // ─── Tags (isOrganic / isFeatured) ──────────────────────────────────────
  // Note: ProductCard computes a tagLabel internally but does not render it
  // as visible text — the flag affects future badge rendering. We verify
  // the component renders without errors when these flags are set.

  it('renders without error for organic products', () => {
    // isOrganic=true should not crash and still show the product
    render(<ProductCard product={makeProduct({ isOrganic: true })} />);
    expect(screen.getByText('Fresh Whole Milk')).toBeInTheDocument();
  });

  it('renders without error for featured products', () => {
    // isFeatured=true should not crash and still show the product
    render(<ProductCard product={makeProduct({ isFeatured: true })} />);
    expect(screen.getByText('Fresh Whole Milk')).toBeInTheDocument();
  });

  it('renders the same product structure for standard products', () => {
    render(<ProductCard product={makeProduct({ isOrganic: false, isFeatured: false })} />);
    expect(screen.getByText('Fresh Whole Milk')).toBeInTheDocument();
  });

  // ─── Rating display ───────────────────────────────────────────────────────

  it('renders rating when averageRating > 0', () => {
    render(<ProductCard product={makeProduct({ averageRating: 4.5, totalReviews: 120 })} />);
    expect(screen.getByText(/4\.5/)).toBeInTheDocument();
  });

  // ─── Product link ─────────────────────────────────────────────────────────

  it('links to the correct product URL', () => {
    render(<ProductCard product={makeProduct({ slug: 'fresh-whole-milk' })} />);
    const links = screen.getAllByRole('link');
    const productLinks = links.filter(l => l.href?.includes('fresh-whole-milk'));
    expect(productLinks.length).toBeGreaterThan(0);
  });

  // ─── Accessibility ────────────────────────────────────────────────────────

  it('renders as an article element with aria-labelledby', () => {
    render(<ProductCard product={makeProduct()} />);
    const article = screen.getByRole('article');
    expect(article).toBeInTheDocument();
    expect(article).toHaveAttribute('aria-labelledby');
  });

  it('image link has descriptive aria-label', () => {
    render(<ProductCard product={makeProduct()} />);
    expect(
      screen.getByLabelText(/view fresh whole milk/i)
    ).toBeInTheDocument();
  });

  // ─── Image fallback ───────────────────────────────────────────────────────

  it('renders product thumbnail when provided', () => {
    render(<ProductCard product={makeProduct({ thumbnail: 'https://cdn.example.com/milk.jpg' })} />);
    const img = screen.getByRole('img', { name: /fresh whole milk/i });
    expect(img).toBeInTheDocument();
  });

  // ─── Variant chips ────────────────────────────────────────────────────────

  it('renders variant chips when product has multiple variants', () => {
    const product = makeProduct({
      hasVariants: true,
      variantCount: 2,
      variantSummaries: [
        { id: 10, packLabel: '500ml', price: 30, mrp: 40, inStock: true },
        { id: 11, packLabel: '1L',    price: 55, mrp: 70, inStock: true },
      ],
      defaultVariant: null,
    });
    render(<ProductCard product={product} />);
    expect(screen.getByText('500ml')).toBeInTheDocument();
    expect(screen.getByText('1L')).toBeInTheDocument();
  });

  it('switches price when a different variant chip is clicked', async () => {
    const product = makeProduct({
      hasVariants: true,
      variantCount: 2,  // must be > 1 for showInlineVariants to be true
      variantSummaries: [
        { id: 10, packLabel: '500ml', price: 30, mrp: 40, inStock: true },
        { id: 11, packLabel: '1L',    price: 55, mrp: 70, inStock: true },
      ],
      defaultVariant: { id: 10, price: 30, mrp: 40, stock: 10 },
    });
    render(<ProductCard product={product} />);

    // Initially shows 500ml price (selectedVariantId = defaultVariant.id = 10)
    expect(screen.getByText(/₹30/)).toBeInTheDocument();

    // Click the 1L chip to switch variant
    fireEvent.click(screen.getByText('1L'));

    await waitFor(() => {
      expect(screen.getByText(/₹55/)).toBeInTheDocument();
    });
  });
});
