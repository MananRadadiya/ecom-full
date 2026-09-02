import { createPortal } from 'react-dom';
import { Sparkles, X, Bot, Send, MessageSquare, RotateCcw, Zap, ArrowRight, Ticket } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { useAiAssistant } from '../../context/AiAssistantContext';

/* ── Parse action blocks from AI response ── */
const ACTION_OFFER_REGEX = /```action-create-offer\s*\n([\s\S]*?)```/g;
const ACTION_COUPON_REGEX = /```action-create-coupon\s*\n([\s\S]*?)```/g;

function parseActionBlocks(content) {
  const actions = [];
  let match;

  // Parse offer actions
  const offerRegex = new RegExp(ACTION_OFFER_REGEX.source, 'g');
  while ((match = offerRegex.exec(content)) !== null) {
    try {
      actions.push({ ...JSON.parse(match[1].trim()), _actionType: 'offer' });
    } catch (_e) { /* skip invalid JSON */ }
  }

  // Parse coupon actions
  const couponRegex = new RegExp(ACTION_COUPON_REGEX.source, 'g');
  while ((match = couponRegex.exec(content)) !== null) {
    try {
      actions.push({ ...JSON.parse(match[1].trim()), _actionType: 'coupon' });
    } catch (_e) { /* skip invalid JSON */ }
  }

  // Strip action blocks from the displayed markdown
  const cleanContent = content
    .replace(/```action-create-offer\s*\n[\s\S]*?```/g, '')
    .replace(/```action-create-coupon\s*\n[\s\S]*?```/g, '')
    .trim();

  return { cleanContent, actions };
}

/* ── Action Button Component (Offers) ── */
function OfferActionButton({ action, onApply }) {
  const typeLabels = {
    flashSale: '⚡ Flash Sale', festival: '🎉 Festival', bogo: '🎁 BOGO',
    combo: '📦 Combo', bundle: '📦 Bundle', categoryDiscount: '🏷️ Category', brandDiscount: '👑 Brand',
  };
  return (
    <button
      onClick={() => onApply(action)}
      className="w-full mt-2 flex items-center gap-3 p-2.5 rounded-xl border-2 border-dashed border-orange-200 bg-orange-50/50 hover:bg-orange-100/70 hover:border-orange-300 transition-all duration-200 group text-left cursor-pointer"
    >
      {action.image ? (
        <div className="w-12 h-10 rounded-lg overflow-hidden border border-orange-200 shrink-0 bg-paper shadow-xs">
          <img src={action.image} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
        </div>
      ) : (
        <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-orange-500 to-orange-600 grid place-items-center shrink-0">
          <Zap size={16} className="text-white" />
        </div>
      )}
      <div className="flex-1 min-w-0">
        <p className="text-[12px] font-bold text-ink leading-tight truncate">{action.title}</p>
        <p className="text-[10.5px] text-muted mt-0.5 flex items-center gap-1.5 flex-wrap">
          <span>{typeLabels[action.type] || action.type} • {action.discountType === 'flat' ? `₹${action.discountValue} off` : `${action.discountValue}% off`}</span>
          {action.image && <span className="text-[9px] font-bold text-orange-600 bg-orange-100 px-1 py-0.2 rounded">✨ Banner</span>}
        </p>
      </div>
      <div className="flex items-center gap-1 text-[10.5px] font-semibold text-orange-600 group-hover:text-orange-700 shrink-0">
        Create Offer <ArrowRight size={12} />
      </div>
    </button>
  );
}

/* ── Action Button Component (Coupons) ── */
function CouponActionButton({ action, onApply }) {
  const isFlat = action.type === 'flat' || action.discountType === 'flat' || (Number(action.value) > 100);
  const isFreeDelivery = action.type === 'freeDelivery';
  const valText = isFreeDelivery ? 'Free Delivery' : isFlat ? `₹${action.value} OFF` : `${action.value}% OFF`;

  return (
    <button
      onClick={() => onApply(action)}
      className="w-full mt-2 flex items-center gap-3 p-2.5 rounded-xl border-2 border-dashed border-emerald-300 bg-emerald-50/60 hover:bg-emerald-100/80 hover:border-emerald-400 transition-all duration-200 group text-left cursor-pointer"
    >
      <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 grid place-items-center shrink-0 shadow-xs">
        <Ticket size={16} className="text-white" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="font-mono font-bold text-[12px] text-emerald-800 bg-emerald-100 px-1.5 py-0.5 rounded tracking-wider">
            {action.code || 'COUPON'}
          </span>
          <span className="text-[11.5px] font-bold text-ink truncate">{valText}</span>
        </div>
        <p className="text-[10.5px] text-muted mt-0.5 truncate">
          {action.description || `Min Order ₹${action.minOrderAmount || action.minPurchase || 0}`}
        </p>
      </div>
      <div className="flex items-center gap-1 text-[10.5px] font-semibold text-emerald-700 group-hover:text-emerald-800 shrink-0">
        Create Coupon <ArrowRight size={12} />
      </div>
    </button>
  );
}

/**
 * Global AI Assistant — FAB button + centered modal.
 * Renders via portal at document.body level so the backdrop
 * blurs everything, including the top nav and sidebar.
 */
export default function AiAssistantModal() {
  const navigate = useNavigate();
  const {
    showAiPanel,
    aiPanelClosing,
    aiConversation,
    aiLoading,
    aiInput,
    setAiInput,
    aiScrollRef,
    aiInputRef,
    suggestions,
    currentPageLabel,
    openAiPanel,
    closeAiPanel,
    resetAiConversation,
    handleAskAi,
  } = useAiAssistant();

  /* Handle "Create" button click */
  const handleApplyAction = (action) => {
    closeAiPanel();
    if (action._actionType === 'coupon') {
      navigate('/coupons');
      setTimeout(() => {
        window.dispatchEvent(new CustomEvent('ai-create-coupon', { detail: action }));
      }, 400);
    } else {
      navigate('/offers');
      setTimeout(() => {
        window.dispatchEvent(new CustomEvent('ai-create-offer', { detail: action }));
      }, 400);
    }
  };

  return (
    <>
      {/* ═══ FLOATING AI FAB ═══ */}
      <button onClick={openAiPanel} className="ai-fab group" title="Ask AI">
        <span className="ai-fab-ping" />
        <span className="ai-fab-glow" />
        <Sparkles size={22} className="relative z-10 text-white group-hover:scale-110 transition-transform" />
      </button>

      {/* ═══ AI MODAL (Portal) ═══ */}
      {showAiPanel && createPortal(
        <>
          {/* Backdrop with blur */}
          <div 
            className={`ai-backdrop ${aiPanelClosing ? 'ai-backdrop-closing' : ''}`}
            onClick={closeAiPanel}
          />
          
          {/* Centered Modal */}
          <div className={`ai-modal-wrapper ${aiPanelClosing ? 'ai-modal-closing' : ''}`}>
          <div className="ai-modal">
            {/* Panel Header */}
            <div className="ai-panel-header">
              <div className="flex items-center gap-3">
                <div className="ai-panel-logo">
                  <div className="ai-panel-logo-inner">
                    <Sparkles size={18} className="text-white" />
                  </div>
                </div>
                <div>
                  <h3 className="text-[15px] font-bold text-ink leading-tight flex items-center gap-2">
                    AI Assistant
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider bg-orange-100 text-orange-600">Beta</span>
                  </h3>
                  <p className="text-[11px] text-muted mt-0.5">Powered by your {currentPageLabel} data</p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                {aiConversation.length > 0 && (
                  <button 
                    onClick={resetAiConversation} 
                    className="w-8 h-8 rounded-lg bg-surface-2 hover:bg-surface-3 grid place-items-center text-muted hover:text-ink transition-all duration-200"
                    title="New conversation"
                  >
                    <RotateCcw size={14} />
                  </button>
                )}
                <button 
                  onClick={closeAiPanel} 
                  className="w-8 h-8 rounded-lg bg-surface-2 hover:bg-red-50 grid place-items-center text-muted hover:text-red-500 transition-all duration-200"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            {/* Conversation Area */}
            <div className="ai-panel-body" ref={aiScrollRef}>
              {/* Welcome state when no conversation */}
              {aiConversation.length === 0 && !aiLoading && (
                <div className="flex flex-col h-full">
                  {/* Welcome Hero */}
                  <div className="text-center pt-6 pb-5">
                    <div className="ai-welcome-icon mx-auto mb-4">
                      <Bot size={28} className="text-orange-600" />
                    </div>
                    <h4 className="text-base font-bold text-ink mb-1">How can I help you today?</h4>
                    <p className="text-xs text-muted max-w-[280px] mx-auto">Ask me anything about your {currentPageLabel.toLowerCase()} — insights, analytics, suggestions & more.</p>
                  </div>

                  {/* Suggestion Grid */}
                  <div className="grid grid-cols-2 gap-2.5 px-1 mt-auto pb-2">
                    {suggestions.map((suggestion, idx) => {
                      const SugIcon = suggestion.icon;
                      return (
                        <button
                          key={idx}
                          onClick={() => handleAskAi(suggestion.text)}
                          className="ai-suggestion-card group text-left"
                          style={{ animationDelay: `${idx * 60}ms` }}
                        >
                          <div className={`ai-suggestion-icon bg-gradient-to-br ${suggestion.gradient}`}>
                            <SugIcon size={13} className="text-white" />
                          </div>
                          <span className="text-[11.5px] font-medium text-ink-2 leading-snug line-clamp-2 group-hover:text-ink transition-colors">{suggestion.text}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Conversation messages */}
              {aiConversation.map((msg, idx) => (
                <div key={idx} className={`ai-message ${msg.role === 'user' ? 'ai-message-user' : 'ai-message-ai'}`}
                     style={{ animationDelay: `${idx * 50}ms` }}>
                  {msg.role === 'ai' && (
                    <div className="ai-message-avatar">
                      <Sparkles size={12} className="text-orange-600" />
                    </div>
                  )}
                  <div className={`ai-message-bubble ${msg.role === 'user' ? 'ai-bubble-user' : 'ai-bubble-ai'} ${msg.isError ? 'ai-bubble-error' : ''}`}>
                    {msg.role === 'ai' ? (() => {
                      const { cleanContent, actions } = parseActionBlocks(msg.content);
                      return (
                        <>
                          <div className="prose prose-sm max-w-none text-ink-2 marker:text-orange-400
                            prose-headings:text-ink prose-headings:font-bold prose-headings:text-sm prose-headings:mt-3 prose-headings:mb-1.5
                            prose-p:text-[13px] prose-p:leading-relaxed prose-p:my-1
                            prose-li:text-[13px] prose-li:leading-relaxed
                            prose-strong:text-ink prose-strong:font-bold
                            prose-code:text-orange-600 prose-code:bg-orange-50 prose-code:px-1 prose-code:py-0.5 prose-code:rounded prose-code:text-xs
                            prose-table:text-xs prose-th:px-2 prose-th:py-1.5 prose-th:text-left prose-th:font-bold prose-th:border-b prose-th:border-line
                            prose-td:px-2 prose-td:py-1.5 prose-td:border-b prose-td:border-line/50">
                            <ReactMarkdown remarkPlugins={[remarkGfm]}>{cleanContent}</ReactMarkdown>
                          </div>
                          {actions.length > 0 && (
                            <div className="mt-3 pt-2 border-t border-line/50">
                              <p className="text-[10px] font-semibold text-muted uppercase tracking-wider mb-1">Quick Actions</p>
                              {actions.map((action, aIdx) => (
                                action._actionType === 'coupon' ? (
                                  <CouponActionButton key={aIdx} action={action} onApply={handleApplyAction} />
                                ) : (
                                  <OfferActionButton key={aIdx} action={action} onApply={handleApplyAction} />
                                )
                              ))}
                            </div>
                          )}
                        </>
                      );
                    })() : (
                      <p className="text-[13px] leading-relaxed">{msg.content}</p>
                    )}
                    <span className="ai-message-time">
                      {msg.timestamp.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  {msg.role === 'user' && (
                    <div className="ai-message-avatar-user">
                      <MessageSquare size={12} />
                    </div>
                  )}
                </div>
              ))}

              {/* Typing indicator */}
              {aiLoading && (
                <div className="ai-message ai-message-ai animate-fade-in">
                  <div className="ai-message-avatar">
                    <Sparkles size={12} className="text-orange-600" />
                  </div>
                  <div className="ai-bubble-ai ai-typing-bubble">
                    <div className="ai-typing-dots">
                      <span /><span /><span />
                    </div>
                    <span className="text-[11px] text-muted ml-2">Analyzing your data...</span>
                  </div>
                </div>
              )}
            </div>

            {/* Input Area */}
            <div className="ai-panel-input-area">
              {aiConversation.length > 0 && !aiLoading && (
                <div className="flex gap-1.5 px-1 pb-2 overflow-x-auto no-scrollbar">
                  {suggestions.slice(0, 3).map((s, i) => (
                    <button key={i} onClick={() => handleAskAi(s.text)}
                      className="shrink-0 text-[10.5px] font-medium px-2.5 py-1.5 rounded-lg border border-line bg-surface-2/60 hover:bg-orange-50 hover:border-orange-200 hover:text-orange-700 text-muted transition-all duration-200 whitespace-nowrap">
                      {s.text.slice(0, 35)}…
                    </button>
                  ))}
                </div>
              )}
              <div className="ai-input-wrapper">
                <input
                  ref={aiInputRef}
                  type="text"
                  value={aiInput}
                  onChange={(e) => setAiInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleAskAi(aiInput)}
                  placeholder="Ask anything about your data..."
                  className="ai-input"
                  disabled={aiLoading}
                />
                <button
                  onClick={() => handleAskAi(aiInput)}
                  disabled={!aiInput.trim() || aiLoading}
                  className="ai-send-btn"
                >
                  <Send size={15} />
                </button>
              </div>
            </div>
          </div>
          </div>
        </>,
        document.body
      )}
    </>
  );
}
