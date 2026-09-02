/**
 * Admin UI Component Tests
 *
 * Covers the pure/presentational admin UI components that have no
 * external dependencies on routers or API clients:
 *
 *  - ToggleSwitch    : aria-checked, disabled, onChange, size variants
 *  - StockLevelBar   : zone colouring, percentage width, showLabel
 *  - StatusTimeline  : current/completed/upcoming steps, cancelled path
 *  - Pagination      : prev/next buttons, page count label, rows-per-page
 */

import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';

// ── Stub lucide-react to avoid ESM transform issues ───────────────────────
jest.mock('lucide-react', () => ({
  ChevronLeft:  ({ size }) => <svg data-testid="chevron-left"  data-size={size} />,
  ChevronRight: ({ size }) => <svg data-testid="chevron-right" data-size={size} />,
  Check:        ({ size }) => <svg data-testid="check-icon"    data-size={size} />,
}));

// Stub Select used inside Pagination
jest.mock('@/components/ui/Select', () => ({
  __esModule: true,
  default: ({ value, onChange, options }) => (
    <select data-testid="rows-select" value={value} onChange={onChange}>
      {options.map(o => (
        <option key={o.value} value={o.value}>{o.label}</option>
      ))}
    </select>
  ),
}));

import ToggleSwitch  from '@/components/ui/ToggleSwitch';
import StockLevelBar from '@/components/ui/StockLevelBar';
import StatusTimeline from '@/components/ui/StatusTimeline';
import Pagination    from '@/components/ui/Pagination';

// ═══════════════════════════════════════════════════════════════════════════
//  ToggleSwitch
// ═══════════════════════════════════════════════════════════════════════════

describe('ToggleSwitch', () => {
  it('renders with role="switch"', () => {
    render(<ToggleSwitch checked={false} onChange={jest.fn()} />);
    expect(screen.getByRole('switch')).toBeInTheDocument();
  });

  it('has aria-checked=false when unchecked', () => {
    render(<ToggleSwitch checked={false} onChange={jest.fn()} />);
    expect(screen.getByRole('switch')).toHaveAttribute('aria-checked', 'false');
  });

  it('has aria-checked=true when checked', () => {
    render(<ToggleSwitch checked={true} onChange={jest.fn()} />);
    expect(screen.getByRole('switch')).toHaveAttribute('aria-checked', 'true');
  });

  it('calls onChange with true when toggled on', () => {
    const onChange = jest.fn();
    render(<ToggleSwitch checked={false} onChange={onChange} />);
    fireEvent.click(screen.getByRole('switch'));
    expect(onChange).toHaveBeenCalledWith(true);
  });

  it('calls onChange with false when toggled off', () => {
    const onChange = jest.fn();
    render(<ToggleSwitch checked={true} onChange={onChange} />);
    fireEvent.click(screen.getByRole('switch'));
    expect(onChange).toHaveBeenCalledWith(false);
  });

  it('does NOT call onChange when disabled', () => {
    const onChange = jest.fn();
    render(<ToggleSwitch checked={false} onChange={onChange} disabled={true} />);
    fireEvent.click(screen.getByRole('switch'));
    expect(onChange).not.toHaveBeenCalled();
  });

  it('renders label text when provided', () => {
    render(<ToggleSwitch checked={false} onChange={jest.fn()} label="Enable notifications" />);
    expect(screen.getByText('Enable notifications')).toBeInTheDocument();
  });

  it('does not render label text when not provided', () => {
    const { container } = render(<ToggleSwitch checked={false} onChange={jest.fn()} />);
    expect(container.querySelector('span.text-ink')).not.toBeInTheDocument();
  });

  it('renders the switch as disabled when disabled=true', () => {
    render(<ToggleSwitch checked={false} onChange={jest.fn()} disabled={true} />);
    expect(screen.getByRole('switch')).toBeDisabled();
  });
});

// ═══════════════════════════════════════════════════════════════════════════
//  StockLevelBar
// ═══════════════════════════════════════════════════════════════════════════

describe('StockLevelBar', () => {
  it('renders without crashing with default props', () => {
    const { container } = render(<StockLevelBar />);
    expect(container.firstChild).toBeInTheDocument();
  });

  it('shows label when showLabel=true', () => {
    render(<StockLevelBar current={25} threshold={10} showLabel={true} />);
    expect(screen.getByText('25')).toBeInTheDocument();
  });

  it('does NOT show label when showLabel=false (default)', () => {
    const { container } = render(
      <StockLevelBar current={25} threshold={10} showLabel={false} />
    );
    expect(container.querySelector('span')).not.toBeInTheDocument();
  });

  it('applies "critical" zone class when stock is 0', () => {
    const { container } = render(
      <StockLevelBar current={0} threshold={10} showLabel={true} />
    );
    const fill = container.querySelector('.stock-bar-fill');
    expect(fill).toHaveClass('critical');
  });

  it('applies "critical" zone class when stock <= threshold', () => {
    const { container } = render(
      <StockLevelBar current={5} threshold={10} showLabel={true} />
    );
    const fill = container.querySelector('.stock-bar-fill');
    expect(fill).toHaveClass('critical');
  });

  it('applies "warning" zone class when stock <= 2x threshold', () => {
    const { container } = render(
      <StockLevelBar current={15} threshold={10} showLabel={true} />
    );
    const fill = container.querySelector('.stock-bar-fill');
    expect(fill).toHaveClass('warning');
  });

  it('applies "healthy" zone class when stock is well above threshold', () => {
    const { container } = render(
      <StockLevelBar current={100} threshold={10} showLabel={true} />
    );
    const fill = container.querySelector('.stock-bar-fill');
    expect(fill).toHaveClass('healthy');
  });

  it('width does not exceed 100%', () => {
    const { container } = render(
      <StockLevelBar current={99999} threshold={10} max={100} />
    );
    const fill = container.querySelector('.stock-bar-fill');
    const width = parseFloat(fill.style.width);
    expect(width).toBeLessThanOrEqual(100);
  });

  it('width is 0% when current is 0', () => {
    const { container } = render(
      <StockLevelBar current={0} threshold={10} max={100} />
    );
    const fill = container.querySelector('.stock-bar-fill');
    expect(fill.style.width).toBe('0%');
  });
});

// ═══════════════════════════════════════════════════════════════════════════
//  StatusTimeline
// ═══════════════════════════════════════════════════════════════════════════

const ORDER_STEPS = [
  { key: 'pending',        label: 'Order Placed' },
  { key: 'confirmed',      label: 'Confirmed' },
  { key: 'packed',         label: 'Packed' },
  { key: 'outForDelivery', label: 'Out for Delivery' },
  { key: 'delivered',      label: 'Delivered' },
];

describe('StatusTimeline', () => {
  it('renders all step labels', () => {
    render(<StatusTimeline steps={ORDER_STEPS} currentStep="confirmed" />);
    ORDER_STEPS.forEach(step => {
      expect(screen.getByText(step.label)).toBeInTheDocument();
    });
  });

  it('marks earlier steps as completed (shows check icon)', () => {
    render(<StatusTimeline steps={ORDER_STEPS} currentStep="packed" />);
    // "Order Placed" and "Confirmed" are before "packed" → should have check icons
    const checkIcons = screen.getAllByTestId('check-icon');
    expect(checkIcons.length).toBe(2); // pending + confirmed
  });

  it('marks no steps as completed when currentStep is the first', () => {
    render(<StatusTimeline steps={ORDER_STEPS} currentStep="pending" />);
    expect(screen.queryByTestId('check-icon')).not.toBeInTheDocument();
  });

  it('marks all non-cancelled prior steps as completed on delivered', () => {
    render(<StatusTimeline steps={ORDER_STEPS} currentStep="delivered" />);
    const checkIcons = screen.getAllByTestId('check-icon');
    expect(checkIcons.length).toBe(4); // all except delivered itself
  });

  it('renders step dates when provided', () => {
    const stepsWithDates = [
      { key: 'pending',   label: 'Order Placed', date: '2026-09-01T10:00:00Z' },
      { key: 'confirmed', label: 'Confirmed',     date: '2026-09-01T10:05:00Z' },
    ];
    render(<StatusTimeline steps={stepsWithDates} currentStep="confirmed" />);
    // Date strings should appear in the DOM
    expect(screen.getAllByText(/2026|Sep|Oct/i).length).toBeGreaterThan(0);
  });

  it('renders correctly with an empty steps array', () => {
    const { container } = render(<StatusTimeline steps={[]} currentStep="pending" />);
    expect(container.querySelector('.timeline')).toBeInTheDocument();
  });

  it('handles cancelled step correctly — no steps marked completed without a date', () => {
    const stepsWithCancel = [
      { key: 'pending',   label: 'Order Placed' },
      { key: 'confirmed', label: 'Confirmed' },
      { key: 'cancelled', label: 'Cancelled' },
    ];
    render(<StatusTimeline steps={stepsWithCancel} currentStep="cancelled" />);
    // No prior steps have dates, so none should show check icons
    expect(screen.queryByTestId('check-icon')).not.toBeInTheDocument();
  });

  it('renders step description when provided', () => {
    const steps = [
      { key: 'pending', label: 'Order Placed', description: 'Your order has been received.' },
    ];
    render(<StatusTimeline steps={steps} currentStep="pending" />);
    expect(screen.getByText('Your order has been received.')).toBeInTheDocument();
  });
});

// ═══════════════════════════════════════════════════════════════════════════
//  Pagination (Admin)
// ═══════════════════════════════════════════════════════════════════════════

describe('Pagination (Admin)', () => {
  it('returns null when totalPages <= 1 and no setLimit', () => {
    const { container } = render(
      <Pagination page={1} setPage={jest.fn()} limit={10} totalPages={1} />
    );
    expect(container.firstChild).toBeNull();
  });

  it('renders page X of Y label', () => {
    render(
      <Pagination
        page={2} setPage={jest.fn()} limit={10} setLimit={jest.fn()} totalPages={5}
      />
    );
    expect(screen.getByText('Page 2 of 5')).toBeInTheDocument();
  });

  it('renders total items count when provided', () => {
    render(
      <Pagination
        page={1} setPage={jest.fn()} limit={10} setLimit={jest.fn()} totalPages={3} totalItems={24}
      />
    );
    expect(screen.getByText(/Total: 24/)).toBeInTheDocument();
  });

  it('disables Prev button on first page', () => {
    render(
      <Pagination
        page={1} setPage={jest.fn()} limit={10} setLimit={jest.fn()} totalPages={5}
      />
    );
    const prevBtn = screen.getByText(/Prev/).closest('button');
    expect(prevBtn).toBeDisabled();
  });

  it('disables Next button on last page', () => {
    render(
      <Pagination
        page={5} setPage={jest.fn()} limit={10} setLimit={jest.fn()} totalPages={5}
      />
    );
    const nextBtn = screen.getByText(/Next/).closest('button');
    expect(nextBtn).toBeDisabled();
  });

  it('calls setPage with decremented value when Prev is clicked', () => {
    const setPage = jest.fn();
    render(
      <Pagination
        page={3} setPage={setPage} limit={10} setLimit={jest.fn()} totalPages={5}
      />
    );
    fireEvent.click(screen.getByText(/Prev/).closest('button'));
    // setPage is called with an updater fn — invoke it to get the value
    const updater = setPage.mock.calls[0][0];
    expect(updater(3)).toBe(2);
  });

  it('calls setPage with incremented value when Next is clicked', () => {
    const setPage = jest.fn();
    render(
      <Pagination
        page={3} setPage={setPage} limit={10} setLimit={jest.fn()} totalPages={5}
      />
    );
    fireEvent.click(screen.getByText(/Next/).closest('button'));
    const updater = setPage.mock.calls[0][0];
    expect(updater(3)).toBe(4);
  });

  it('renders rows-per-page selector', () => {
    render(
      <Pagination
        page={1} setPage={jest.fn()} limit={10} setLimit={jest.fn()} totalPages={3}
      />
    );
    expect(screen.getByTestId('rows-select')).toBeInTheDocument();
  });

  it('calls setLimit and resets page to 1 when rows-per-page changes', () => {
    const setPage = jest.fn();
    const setLimit = jest.fn();
    render(
      <Pagination
        page={3} setPage={setPage} limit={10} setLimit={setLimit} totalPages={10}
      />
    );

    fireEvent.change(screen.getByTestId('rows-select'), { target: { value: '20' } });
    expect(setLimit).toHaveBeenCalledWith(20);
    expect(setPage).toHaveBeenCalledWith(1);
  });
});
