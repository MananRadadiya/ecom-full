/**
 * Component tests for checkout flow components:
 *   - PaymentMethod: selection, COD, online, saved payments, Continue button
 *   - AddressSelection: rendering addresses, selecting, "Add New" button, Deliver Here
 *   - OrderReview: item listing, price display, Place Order / Pay Now button label
 *
 * All API calls (apiClient) and context hooks (useAuth) are mocked.
 */

import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';

// ── Mock Next.js modules ───────────────────────────────────────────────────
jest.mock('next/image', () => ({
  __esModule: true,
  default: ({ alt, src }) => <img alt={alt} src={src} />,
}));

// ── Mock apiClient ─────────────────────────────────────────────────────────
const mockApiGet = jest.fn();
const mockApiPost = jest.fn();
jest.mock('@/lib/apiClient', () => ({
  __esModule: true,
  default: {
    get: (...args) => mockApiGet(...args),
    post: (...args) => mockApiPost(...args),
  },
}));

// ── Mock react-hot-toast ───────────────────────────────────────────────────
jest.mock('react-hot-toast', () => ({
  __esModule: true,
  default: { success: jest.fn(), error: jest.fn() },
  toast: { success: jest.fn(), error: jest.fn() },
}));

// ── Mock AddressModal (not under test) ────────────────────────────────────
jest.mock('@/components/ui/AddressModal', () => ({
  __esModule: true,
  default: ({ isOpen, onClose }) =>
    isOpen ? (
      <div data-testid="address-modal">
        <button onClick={onClose}>Close Modal</button>
      </div>
    ) : null,
}));

// ── Mock useAuth ───────────────────────────────────────────────────────────
jest.mock('@/context/AuthContext', () => ({
  useAuth: () => ({
    user: { name: 'Manan Radadiya', mobile: '9876543210' },
  }),
}));

import PaymentMethod from '@/components/checkout/PaymentMethod';
import AddressSelection from '@/components/checkout/AddressSelection';
import OrderReview from '@/components/checkout/OrderReview';

// ─── Mock data ─────────────────────────────────────────────────────────────

const mockAddresses = [
  {
    id: 1, type: 'Home', name: 'Manan Radadiya',
    addressLine1: '12 MG Road', addressLine2: '',
    city: 'Ahmedabad', state: 'Gujarat', pincode: '380001',
    mobile: '9876543210', isDefault: true,
  },
  {
    id: 2, type: 'Work', name: 'Manan Radadiya',
    addressLine1: '45 Ashram Road', addressLine2: '',
    city: 'Ahmedabad', state: 'Gujarat', pincode: '380009',
    mobile: '9876543210', isDefault: false,
  },
];

const mockCart = {
  items: [
    {
      id: 1, _id: 1,
      product: { name: 'Fresh Milk 1L', thumbnail: null },
      quantity: 2,
      price: 60,
      mrp: 75,
    },
    {
      id: 2, _id: 2,
      product: { name: 'Brown Bread', thumbnail: null },
      quantity: 1,
      price: 45,
      mrp: 50,
    },
  ],
};

const mockCheckoutData = {
  addressId: 1,
  slot: 'Morning (7–11 AM)',
  paymentMethod: 'cod',
};

// ═══════════════════════════════════════════════════════════════════════════
//  PaymentMethod Component Tests
// ═══════════════════════════════════════════════════════════════════════════

describe('PaymentMethod', () => {
  beforeEach(() => {
    mockApiGet.mockResolvedValue({ data: [] }); // no saved payments by default
  });
  afterEach(() => jest.clearAllMocks());

  it('shows loading state initially', () => {
    // Never resolve so it stays in loading
    mockApiGet.mockReturnValue(new Promise(() => {}));
    render(
      <PaymentMethod
        selectedPayment={null}
        onSelect={jest.fn()}
        onNext={jest.fn()}
        onBack={jest.fn()}
      />
    );
    expect(screen.getByText(/loading payment/i)).toBeInTheDocument();
  });

  it('renders standard payment methods after load', async () => {
    render(
      <PaymentMethod
        selectedPayment="online"
        onSelect={jest.fn()}
        onNext={jest.fn()}
        onBack={jest.fn()}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('Pay Online')).toBeInTheDocument();
      expect(screen.getByText('Cash on Delivery')).toBeInTheDocument();
    });
  });

  it('calls onSelect when a payment method is clicked', async () => {
    const onSelect = jest.fn();
    render(
      <PaymentMethod
        selectedPayment="online"
        onSelect={onSelect}
        onNext={jest.fn()}
        onBack={jest.fn()}
      />
    );

    await waitFor(() => screen.getByText('Cash on Delivery'));
    fireEvent.click(screen.getByText('Cash on Delivery'));

    expect(onSelect).toHaveBeenCalledWith('cod');
  });

  it('disables Continue button when no payment selected', async () => {
    render(
      <PaymentMethod
        selectedPayment={null}
        onSelect={jest.fn()}
        onNext={jest.fn()}
        onBack={jest.fn()}
      />
    );

    await waitFor(() => screen.getByText('Continue'));
    expect(screen.getByText('Continue').closest('button')).toBeDisabled();
  });

  it('enables Continue button when payment is selected', async () => {
    render(
      <PaymentMethod
        selectedPayment="cod"
        onSelect={jest.fn()}
        onNext={jest.fn()}
        onBack={jest.fn()}
      />
    );

    await waitFor(() => screen.getByText('Continue'));
    expect(screen.getByText('Continue').closest('button')).not.toBeDisabled();
  });

  it('calls onNext when Continue button is clicked', async () => {
    const onNext = jest.fn();
    render(
      <PaymentMethod
        selectedPayment="cod"
        onSelect={jest.fn()}
        onNext={onNext}
        onBack={jest.fn()}
      />
    );

    await waitFor(() => screen.getByText('Continue'));
    fireEvent.click(screen.getByText('Continue'));

    expect(onNext).toHaveBeenCalledTimes(1);
  });

  it('calls onBack when Back button is clicked', async () => {
    const onBack = jest.fn();
    render(
      <PaymentMethod
        selectedPayment="cod"
        onSelect={jest.fn()}
        onNext={jest.fn()}
        onBack={onBack}
      />
    );

    await waitFor(() => screen.getByText('Back'));
    fireEvent.click(screen.getByText('Back'));

    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('renders saved payment methods when returned from API', async () => {
    mockApiGet.mockResolvedValue({
      data: [
        { id: 10, type: 'card', label: 'HDFC Visa', brand: 'Visa', last4: '4242', isDefault: 1 },
      ],
    });

    render(
      <PaymentMethod
        selectedPayment={null}
        onSelect={jest.fn()}
        onNext={jest.fn()}
        onBack={jest.fn()}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('HDFC Visa')).toBeInTheDocument();
      expect(screen.getByText(/Visa ending in 4242/i)).toBeInTheDocument();
    });
  });

  it('renders "Other Methods" section heading', async () => {
    render(
      <PaymentMethod
        selectedPayment="online"
        onSelect={jest.fn()}
        onNext={jest.fn()}
        onBack={jest.fn()}
      />
    );
    await waitFor(() => {
      expect(screen.getByText(/other methods/i)).toBeInTheDocument();
    });
  });
});

// ═══════════════════════════════════════════════════════════════════════════
//  AddressSelection Component Tests
// ═══════════════════════════════════════════════════════════════════════════

describe('AddressSelection', () => {
  beforeEach(() => {
    mockApiGet.mockResolvedValue({ data: mockAddresses });
  });
  afterEach(() => jest.clearAllMocks());

  it('shows loading state initially', () => {
    mockApiGet.mockReturnValue(new Promise(() => {}));
    render(
      <AddressSelection
        selectedAddressId={null}
        onSelect={jest.fn()}
        onNext={jest.fn()}
      />
    );
    expect(screen.getByText(/loading addresses/i)).toBeInTheDocument();
  });

  it('renders all addresses after load', async () => {
    render(
      <AddressSelection
        selectedAddressId={1}
        onSelect={jest.fn()}
        onNext={jest.fn()}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('12 MG Road')).toBeInTheDocument();
      expect(screen.getByText('45 Ashram Road')).toBeInTheDocument();
    });
  });

  it('marks the default address with a Default badge', async () => {
    render(
      <AddressSelection
        selectedAddressId={1}
        onSelect={jest.fn()}
        onNext={jest.fn()}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('Default')).toBeInTheDocument();
    });
  });

  it('calls onSelect when an address card is clicked', async () => {
    const onSelect = jest.fn();
    render(
      <AddressSelection
        selectedAddressId={1}
        onSelect={onSelect}
        onNext={jest.fn()}
      />
    );

    await waitFor(() => screen.getByText('45 Ashram Road'));
    fireEvent.click(screen.getByText('45 Ashram Road').closest('div[class*="rounded"]') || screen.getByText('45 Ashram Road'));

    expect(onSelect).toHaveBeenCalled();
  });

  it('disables Deliver Here button when no address selected', async () => {
    render(
      <AddressSelection
        selectedAddressId={null}
        onSelect={jest.fn()}
        onNext={jest.fn()}
      />
    );

    await waitFor(() => screen.getByText('Deliver Here'));
    expect(screen.getByText('Deliver Here').closest('button')).toBeDisabled();
  });

  it('enables Deliver Here button when address is selected', async () => {
    render(
      <AddressSelection
        selectedAddressId={1}
        onSelect={jest.fn()}
        onNext={jest.fn()}
      />
    );

    await waitFor(() => screen.getByText('Deliver Here'));
    expect(screen.getByText('Deliver Here').closest('button')).not.toBeDisabled();
  });

  it('calls onNext when Deliver Here is clicked', async () => {
    const onNext = jest.fn();
    render(
      <AddressSelection
        selectedAddressId={1}
        onSelect={jest.fn()}
        onNext={onNext}
      />
    );

    await waitFor(() => screen.getByText('Deliver Here'));
    fireEvent.click(screen.getByText('Deliver Here'));

    expect(onNext).toHaveBeenCalledTimes(1);
  });

  it('renders Add New Address button', async () => {
    render(
      <AddressSelection
        selectedAddressId={1}
        onSelect={jest.fn()}
        onNext={jest.fn()}
      />
    );

    await waitFor(() => {
      expect(screen.getByText(/add new address/i)).toBeInTheDocument();
    });
  });

  it('opens address modal when Add New Address is clicked', async () => {
    render(
      <AddressSelection
        selectedAddressId={1}
        onSelect={jest.fn()}
        onNext={jest.fn()}
      />
    );

    await waitFor(() => screen.getByText(/add new address/i));
    fireEvent.click(screen.getByText(/add new address/i));

    expect(screen.getByTestId('address-modal')).toBeInTheDocument();
  });
});

// ═══════════════════════════════════════════════════════════════════════════
//  OrderReview Component Tests
// ═══════════════════════════════════════════════════════════════════════════

describe('OrderReview', () => {
  beforeEach(() => {
    mockApiGet.mockResolvedValue({ data: mockAddresses });
  });
  afterEach(() => jest.clearAllMocks());

  it('renders all order items', async () => {
    render(
      <OrderReview
        checkoutData={mockCheckoutData}
        cart={mockCart}
        onBack={jest.fn()}
        onPlaceOrder={jest.fn()}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('Fresh Milk 1L')).toBeInTheDocument();
      expect(screen.getByText('Brown Bread')).toBeInTheDocument();
    });
  });

  it('renders item quantities', async () => {
    render(
      <OrderReview
        checkoutData={mockCheckoutData}
        cart={mockCart}
        onBack={jest.fn()}
        onPlaceOrder={jest.fn()}
      />
    );

    await waitFor(() => {
      expect(screen.getByText(/Qty: 2/)).toBeInTheDocument();
      expect(screen.getByText(/Qty: 1/)).toBeInTheDocument();
    });
  });

  it('renders item prices correctly', async () => {
    render(
      <OrderReview
        checkoutData={mockCheckoutData}
        cart={mockCart}
        onBack={jest.fn()}
        onPlaceOrder={jest.fn()}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('₹120')).toBeInTheDocument(); // 2 × 60
      expect(screen.getByText('₹45')).toBeInTheDocument();  // 1 × 45
    });
  });

  it('renders delivery slot', async () => {
    render(
      <OrderReview
        checkoutData={mockCheckoutData}
        cart={mockCart}
        onBack={jest.fn()}
        onPlaceOrder={jest.fn()}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('Morning (7–11 AM)')).toBeInTheDocument();
    });
  });

  it('renders payment method label', async () => {
    render(
      <OrderReview
        checkoutData={{ ...mockCheckoutData, paymentMethod: 'cod' }}
        cart={mockCart}
        onBack={jest.fn()}
        onPlaceOrder={jest.fn()}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('Cash on Delivery')).toBeInTheDocument();
    });
  });

  it('shows "Place Order" button for COD', async () => {
    render(
      <OrderReview
        checkoutData={{ ...mockCheckoutData, paymentMethod: 'cod' }}
        cart={mockCart}
        onBack={jest.fn()}
        onPlaceOrder={jest.fn()}
        isOnlinePayment={false}
      />
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /place order/i })).toBeInTheDocument();
    });
  });

  it('shows "Pay Now" button for online payment', async () => {
    render(
      <OrderReview
        checkoutData={{ ...mockCheckoutData, paymentMethod: 'online' }}
        cart={mockCart}
        onBack={jest.fn()}
        onPlaceOrder={jest.fn()}
        isOnlinePayment={true}
      />
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /pay now/i })).toBeInTheDocument();
    });
  });

  it('shows "Processing..." when processing=true', async () => {
    render(
      <OrderReview
        checkoutData={mockCheckoutData}
        cart={mockCart}
        onBack={jest.fn()}
        onPlaceOrder={jest.fn()}
        processing={true}
      />
    );

    await waitFor(() => {
      expect(screen.getByText(/processing\.\.\./i)).toBeInTheDocument();
    });
  });

  it('calls onPlaceOrder when Place Order button is clicked', async () => {
    const onPlaceOrder = jest.fn();
    render(
      <OrderReview
        checkoutData={mockCheckoutData}
        cart={mockCart}
        onBack={jest.fn()}
        onPlaceOrder={onPlaceOrder}
        isOnlinePayment={false}
      />
    );

    await waitFor(() => screen.getByRole('button', { name: /place order/i }));
    fireEvent.click(screen.getByRole('button', { name: /place order/i }));

    expect(onPlaceOrder).toHaveBeenCalledTimes(1);
  });

  it('calls onBack when Back button is clicked', async () => {
    const onBack = jest.fn();
    render(
      <OrderReview
        checkoutData={mockCheckoutData}
        cart={mockCart}
        onBack={onBack}
        onPlaceOrder={jest.fn()}
      />
    );

    await waitFor(() => screen.getByRole('button', { name: /back/i }));
    fireEvent.click(screen.getByRole('button', { name: /back/i }));

    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('renders Review Your Order heading', async () => {
    render(
      <OrderReview
        checkoutData={mockCheckoutData}
        cart={mockCart}
        onBack={jest.fn()}
        onPlaceOrder={jest.fn()}
      />
    );

    expect(screen.getByText('Review Your Order')).toBeInTheDocument();
  });

  it('renders item count in header', async () => {
    render(
      <OrderReview
        checkoutData={mockCheckoutData}
        cart={mockCart}
        onBack={jest.fn()}
        onPlaceOrder={jest.fn()}
      />
    );

    await waitFor(() => {
      expect(screen.getByText(/items in order \(2\)/i)).toBeInTheDocument();
    });
  });
});
