'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCart } from '@/hooks/useCart';
import { formatPrice } from '@/lib/formatters';
import { Check, ChevronRight, ShieldAlert } from 'lucide-react';
import toast from 'react-hot-toast';
import orderService from '@/services/orderService';
import { useAuth } from '@/context/AuthContext';
import OtpTimer from '@/components/ui/OtpTimer';

import AddressSelection from '@/components/checkout/AddressSelection';
import DeliverySlot from '@/components/checkout/DeliverySlot';
import PaymentMethod from '@/components/checkout/PaymentMethod';
import OrderReview from '@/components/checkout/OrderReview';

const STEPS = [
  { id: 1, label: 'Address' },
  { id: 2, label: 'Slot' },
  { id: 3, label: 'Payment' },
  { id: 4, label: 'Review' }
];

const ONLINE_METHODS = ['online'];

/** Load Razorpay checkout script once */
function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (document.getElementById('razorpay-checkout-script')) {
      return resolve(true);
    }
    const script = document.createElement('script');
    script.id = 'razorpay-checkout-script';
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function CheckoutPage() {
  const router = useRouter();
  const { user, requestVerificationOTP, verifyOTP, refreshUser } = useAuth();
  const { cart, loading, subtotal, mrpTotal, totalSavings, clearCart, summary } = useCart();
  const [currentStep, setCurrentStep] = useState(1);
  const [otp, setOtp] = useState('');
  const [otpLoading, setOtpLoading] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [processing, setProcessing] = useState(false);

  const [checkoutData, setCheckoutData] = useState({
    addressId: null,
    slot: null,
    paymentMethod: null
  });

  if (loading) {
    return <div className="container py-20 grid place-items-center"><span className="spinner w-8 h-8" /></div>;
  }

  const items = cart?.items || [];
  if (items.length === 0) {
    return (
      <div className="container py-20 text-center">
        <h2 className="text-2xl font-semibold mb-4">Your bag is empty</h2>
        <Link href="/shop" className="btn btn-primary">Continue Shopping</Link>
      </div>
    );
  }

  const delivery = summary?.delivery !== undefined ? summary.delivery : (subtotal >= 499 ? 0 : 40);
  const couponDiscount = summary?.couponDiscount || cart?.coupon?.discount || 0;
  const offerDiscount = summary?.offerDiscount || 0;
  const total = summary?.finalTotal || (subtotal + delivery - couponDiscount - offerDiscount);
  const mrpSavings = summary?.productDiscount || (mrpTotal - subtotal);

  const isOnlinePayment = ONLINE_METHODS.includes(checkoutData.paymentMethod)
    || (checkoutData.paymentMethod && checkoutData.paymentMethod.startsWith('saved_'));

  const handlePlaceOrder = async () => {
    if (processing) return; // prevent double-clicks
    setProcessing(true);
    const loadId = toast.loading(isOnlinePayment ? 'Preparing payment...' : 'Placing order...');

    try {
      // 1. Create the internal order
      // Normalize saved payment methods to 'online' for the backend
      const normalizedPaymentMethod = checkoutData.paymentMethod?.startsWith('saved_')
        ? 'online'
        : checkoutData.paymentMethod;
      const payload = {
        addressId: checkoutData.addressId,
        paymentMethod: normalizedPaymentMethod,
        deliverySlotId: checkoutData.slot?.id || null,
        customerNote: checkoutData.note || null,
        expectedTotal: total,
      };
      const orderRes = await orderService.createOrder(payload);
      const newOrder = orderRes.data;

      // 2. COD — done immediately
      if (!isOnlinePayment) {
        toast.success('Order placed successfully!', { id: loadId });
        clearCart(); // Sync frontend cart state
        router.push('/orders');
        return;
      }

      // 3. Online payment — create Razorpay order
      const internalOrderId = newOrder?.id || newOrder?._id;
      const newOrderId = newOrder?.orderId; // human-readable order ID for redirect
      const payRes = await orderService.createPaymentOrder(internalOrderId);
      const payData = payRes.data;

      // 4. Load Razorpay script
      const scriptLoaded = await loadRazorpayScript();
      if (!scriptLoaded) {
        toast.error('Failed to load payment gateway. Please try again.', { id: loadId });
        setProcessing(false);
        // Don't clear cart here — let user retry from order page
        router.push(`/orders/${newOrderId}`);
        return;
      }

      toast.dismiss(loadId);
      clearCart(); // Sync frontend — backend already cleared cart during order creation

      // 5. Open Razorpay Checkout
      const options = {
        key: payData.keyId,
        amount: payData.amount,
        currency: payData.currency,
        name: 'Grocery Store',
        description: `Order #${newOrderId || ''}`,
        order_id: payData.razorpayOrderId,
        prefill: {
          name: user?.name || '',
          email: user?.email || '',
          contact: user?.mobile || '',
        },
        theme: { color: '#18181b' },
        retry: { enabled: false },
        handler: async (response) => {
          // 6. Payment succeeded in Razorpay — verify on backend
          const verifyId = toast.loading('Verifying payment...');
          try {
            await orderService.verifyPayment({
              orderId: internalOrderId,
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            });
            toast.success('Payment successful! Order confirmed.', { id: verifyId });
            router.push('/orders');
          } catch (verifyErr) {
            toast.error(verifyErr.message || 'Payment verification failed. Please contact support.', { id: verifyId });
            router.push(`/orders/${newOrderId}`);
          } finally {
            setProcessing(false);
          }
        },
        modal: {
          ondismiss: () => {
            // User closed the Razorpay modal — redirect to order page to retry or switch to COD
            toast('Payment not completed. You can retry or switch to Cash on Delivery.', { icon: 'ℹ️' });
            setProcessing(false);
            router.push(`/orders/${newOrderId}`);
          },
        },
      };

      const razorpay = new window.Razorpay(options);
      razorpay.on('payment.failed', (resp) => {
        toast.error(resp.error?.description || 'Payment failed. You can retry or switch to Cash on Delivery.');
        // Force-close the Razorpay modal — this triggers ondismiss which handles the redirect
        razorpay.close();
      });
      razorpay.open();
    } catch (err) {
      toast.error(err.message || 'Failed to place order', { id: loadId });
      setProcessing(false);
    }
  };

  const handleSendOTP = async () => {
    setOtpLoading(true);
    try {
      await requestVerificationOTP();
      setOtpSent(true);
      setOtp('');
      toast.success('Verification code sent to your email');
    } catch (err) {
      toast.error(err.message || 'Failed to send OTP');
    } finally {
      setOtpLoading(false);
    }
  };

  const handleVerifyOTP = async (e) => {
    e.preventDefault();
    if (otp.length !== 6) return toast.error('OTP must be 6 digits');
    setOtpLoading(true);
    try {
      await verifyOTP({ email: user.email, otp, purpose: 'verify_email' });
      await refreshUser(); // Fetch updated user data
      toast.success('Account verified successfully!');
    } catch (err) {
      toast.error(err.message || 'Verification failed');
    } finally {
      setOtpLoading(false);
    }
  };

  if (user?.status === 'pending') {
    return (
      <div className="container py-20 flex flex-col items-center justify-center text-center">
        <div className="max-w-md w-full bg-paper p-8 rounded-lg border border-line shadow-sm">
          <div className="w-16 h-16 bg-accent-wash text-accent rounded-full flex items-center justify-center mx-auto mb-6">
            <ShieldAlert size={32} />
          </div>
          <h2 className="text-2xl font-semibold mb-2">Account Verification Required</h2>
          <p className="text-ink-2 mb-8">
            You must verify your email address before you can proceed to checkout.
          </p>
          
          {!otpSent ? (
            <button 
              onClick={handleSendOTP} 
              disabled={otpLoading}
              className="btn btn-primary w-full"
            >
              {otpLoading ? 'Sending...' : 'Send Verification Code'}
            </button>
          ) : (
            <form onSubmit={handleVerifyOTP} className="flex flex-col gap-4">
              <p className="text-sm text-ink-2 text-left mb-2">
                We sent a 6-digit code to <strong>{user.email}</strong>.
              </p>
              <label className="flex flex-col gap-1.5 text-left">
                <span className="text-eyebrow uppercase font-semibold text-muted">6-Digit Code</span>
                <input
                  type="text"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="000000"
                  className="field text-center tracking-widest font-mono text-lg"
                  maxLength={6}
                  required
                  autoFocus
                />
                <OtpTimer onResend={handleSendOTP} loading={otpLoading} />
              </label>
              <button type="submit" disabled={otpLoading || otp.length !== 6} className="btn btn-primary w-full mt-1">
                {otpLoading ? 'Verifying...' : 'Verify & Continue'}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="container py-8 lg:py-12">
      <h1 className="text-[clamp(1.8rem,3vw,2.4rem)] mb-8 text-center sm:text-left">Checkout</h1>

      <div className="grid lg:grid-cols-[1fr_360px] gap-12 items-start">
        <div className="w-full">
          {/* Stepper Header */}
          <div className="flex items-center justify-between mb-8 overflow-x-auto pb-4 scrollbar-hide">
            {STEPS.map((step, index) => {
              const isActive = currentStep === step.id;
              const isCompleted = currentStep > step.id;
              return (
                <div key={step.id} className="flex items-center shrink-0">
                  <div className={`flex items-center gap-2 ${isActive ? 'text-ink' : isCompleted ? 'text-ink' : 'text-muted'}`}>
                    <div className={`w-7 h-7 rounded-full flex items-center justify-center text-sm font-semibold transition-colors ${isActive ? 'bg-ink text-paper' : isCompleted ? 'bg-accent text-paper' : 'bg-surface-2'}`}>
                      {isCompleted ? <Check size={14} strokeWidth={3} /> : step.id}
                    </div>
                    <span className="font-semibold text-sm hidden sm:inline-block">{step.label}</span>
                  </div>
                  {index < STEPS.length - 1 && (
                    <div className="mx-3 sm:mx-4 text-line-strong"><ChevronRight size={18} /></div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Stepper Content */}
          <div className="bg-paper rounded-lg">
            {currentStep === 1 && (
              <AddressSelection
                selectedAddressId={checkoutData.addressId}
                onSelect={(id) => setCheckoutData({ ...checkoutData, addressId: id })}
                onNext={() => setCurrentStep(2)}
              />
            )}

            {currentStep === 2 && (
              <DeliverySlot
                selectedSlot={checkoutData.slot}
                onSelect={(slot) => setCheckoutData({ ...checkoutData, slot })}
                onNext={() => setCurrentStep(3)}
                onBack={() => setCurrentStep(1)}
              />
            )}

            {currentStep === 3 && (
              <PaymentMethod
                selectedPayment={checkoutData.paymentMethod}
                onSelect={(paymentMethod) => setCheckoutData({ ...checkoutData, paymentMethod })}
                onNext={() => setCurrentStep(4)}
                onBack={() => setCurrentStep(2)}
              />
            )}

            {currentStep === 4 && (
              <OrderReview
                checkoutData={checkoutData}
                cart={cart}
                onBack={() => setCurrentStep(3)}
                onPlaceOrder={handlePlaceOrder}
                processing={processing}
                isOnlinePayment={isOnlinePayment}
              />
            )}
          </div>
        </div>

        {/* Order Summary Sidebar */}
        <aside className="sticky top-[calc(var(--header-h)+24px)] border border-line rounded-md p-6 bg-surface-2 sm:bg-transparent">
          <h2 className="font-sans text-sm font-semibold uppercase tracking-wide text-muted mb-5">Order summary</h2>
          <div className="flex flex-col gap-3 text-sm tnum">
            <Row label="Item Total" value={formatPrice(mrpTotal)} />
            {mrpSavings > 0 && <Row label="Product Discounts" value={`−${formatPrice(mrpSavings)}`} accent />}
            {offerDiscount > 0 && <Row label={`Offer (${summary?.appliedOffer?.title || 'Applied'})`} value={`−${formatPrice(offerDiscount)}`} accent />}
            {couponDiscount > 0 && <Row label={`Coupon (${cart.coupon?.code})`} value={`−${formatPrice(couponDiscount)}`} accent />}
            <Row label="Delivery" value={summary?.isFreeDelivery ? 'Free' : (delivery === 0 ? 'Free' : formatPrice(delivery))} />
            {summary?.deliveryDiscount > 0 && <Row label="Delivery Discount" value={`−${formatPrice(summary.deliveryDiscount)}`} accent />}
          </div>

          {/* GST Breakdown */}
          <div className="flex flex-col gap-2 mt-4 pt-4 border-t border-line text-xs">
            <Row label="Taxable value" value={`₹${((subtotal - couponDiscount) / 1.05).toFixed(2)}`} muted />
            <Row label="CGST (2.5%)" value={`₹${(((subtotal - couponDiscount) - ((subtotal - couponDiscount) / 1.05)) / 2).toFixed(2)}`} muted />
            <Row label="SGST (2.5%)" value={`₹${(((subtotal - couponDiscount) - ((subtotal - couponDiscount) / 1.05)) / 2).toFixed(2)}`} muted />
          </div>

          <div className="flex items-center justify-between pt-4 mt-4 border-t border-line">
            <span className="font-sans font-semibold">Total Payable</span>
            <span className="text-2xl font-semibold tabular-nums">{formatPrice(total)}</span>
          </div>

          <div className="mt-4 p-3 bg-paper border border-line rounded-sm text-xs text-muted flex items-center gap-2">
            <Check size={14} className="text-accent" /> Safe and secure payments. 100% Authentic products.
          </div>
        </aside>
      </div>
    </div>
  );
}

function Row({ label, value, muted, accent }) {
  return (
    <div className="flex items-center justify-between">
      <span className={muted ? 'text-muted' : 'text-ink-2'}>{label}</span>
      <span className={accent ? 'text-accent font-semibold' : muted ? 'text-muted line-through' : 'text-ink font-medium'}>{value}</span>
    </div>
  );
}
