'use client';

import { useState, useEffect } from 'react';
import { Clock, Calendar, Check, Loader2 } from 'lucide-react';
import apiClient from '@/lib/apiClient';

function formatTime12h(timeStr) {
  if (!timeStr) return '';
  const [h, m] = timeStr.split(':');
  let hour = parseInt(h, 10);
  const ampm = hour >= 12 ? 'PM' : 'AM';
  hour = hour % 12 || 12;
  return `${hour}:${m} ${ampm}`;
}

export default function DeliverySlot({ selectedSlot, onSelect, onNext, onBack }) {
  const [days, setDays] = useState([]);
  const [selectedDate, setSelectedDate] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchSlots() {
      try {
        const res = await apiClient.get('/settings/public');
        const slots = res.data?.deliverySlots || [];
        
        const generatedDays = [];
        const today = new Date();
        const currentHour = today.getHours();
        const currentMinute = today.getMinutes();
        
        for (let i = 0; i < 3; i++) {
          const d = new Date(today);
          d.setDate(today.getDate() + i);
          
          let dateLabel = '';
          if (i === 0) dateLabel = 'Today, ';
          else if (i === 1) dateLabel = 'Tomorrow, ';
          else dateLabel = d.toLocaleDateString('en-US', { weekday: 'long' }) + ', ';
          
          dateLabel += d.toLocaleDateString('en-US', { day: 'numeric', month: 'short' });
          
          let daySlots = [];
          if (i === 0) {
            daySlots = slots.filter(s => {
              const [startH, startM] = s.startTime.split(':').map(Number);
              if (startH > currentHour) return true;
              if (startH === currentHour && startM > currentMinute) return true;
              return false;
            });
          } else {
            daySlots = slots;
          }
          
          const times = daySlots.map(s => `${formatTime12h(s.startTime)} - ${formatTime12h(s.endTime)}`);
          
          if (times.length > 0 || i !== 0) {
            generatedDays.push({
              id: i.toString(),
              date: dateLabel,
              times: times
            });
          }
        }
        
        setDays(generatedDays);
        if (generatedDays.length > 0) {
          setSelectedDate(generatedDays[0].id);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    fetchSlots();
  }, []);

  const activeDate = days.find(s => s.id === selectedDate);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-muted animate-fade-in">
        <Loader2 className="animate-spin mr-2" size={24} /> Loading slots...
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      <h2 className="text-xl font-semibold mb-6">Select Delivery Slot</h2>

      <div className="flex gap-2 mb-6 overflow-x-auto pb-2 scrollbar-hide">
        {days.map(slot => (
          <button
            key={slot.id}
            onClick={() => setSelectedDate(slot.id)}
            className={`whitespace-nowrap px-4 py-2.5 rounded-md border-2 font-medium transition-colors ${selectedDate === slot.id ? 'border-ink bg-surface-2 text-ink' : 'border-line text-muted hover:border-line-strong'}`}
          >
            <div className="flex items-center gap-2">
              <Calendar size={16} />
              {slot.date}
            </div>
          </button>
        ))}
      </div>

      <div className="grid sm:grid-cols-2 gap-4 mb-8">
        {activeDate?.times.length === 0 ? (
          <div className="col-span-2 text-center py-8 text-muted border-2 border-dashed border-line rounded-md">
            No more delivery slots available for this day.
          </div>
        ) : (
          activeDate?.times.map(time => {
            const slotValue = `${activeDate.date} | ${time}`;
            const isSelected = selectedSlot === slotValue;
            return (
              <div
                key={time}
                onClick={() => onSelect(slotValue)}
                className={`relative p-4 rounded-md border-2 cursor-pointer transition-all flex items-center justify-between ${isSelected ? 'border-ink bg-surface-2' : 'border-line hover:border-line-strong bg-paper'}`}
              >
                <div className="flex items-center gap-3">
                  <Clock size={18} className={isSelected ? 'text-ink' : 'text-muted'} />
                  <span className={`font-medium ${isSelected ? 'text-ink' : 'text-ink-2'}`}>{time}</span>
                </div>
                {isSelected && <Check size={18} className="text-ink" />}
              </div>
            );
          })
        )}
      </div>

      <div className="flex justify-between border-t border-line pt-6">
        <button onClick={onBack} className="btn btn-secondary">
          Back
        </button>
        <button 
          onClick={onNext} 
          disabled={!selectedSlot}
          className="btn btn-primary px-8"
        >
          Continue
        </button>
      </div>
    </div>
  );
}
