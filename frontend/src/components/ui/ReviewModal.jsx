import { useState } from 'react';
import { X, Star, Upload, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import apiClient from '@/lib/apiClient';

export default function ReviewModal({ isOpen, onClose, product, onReviewSubmitted }) {
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(false);

  if (!isOpen || !product) return null;

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files);
    if (images.length + files.length > 3) {
      toast.error('You can only upload up to 3 images');
      return;
    }
    
    // Convert to mock Base64 for the mock DB
    files.forEach(file => {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImages(prev => [...prev, reader.result]);
      };
      reader.readAsDataURL(file);
    });
  };

  const removeImage = (index) => {
    setImages(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (rating === 0) {
      toast.error('Please select a rating');
      return;
    }
    if (!title.trim() || !comment.trim()) {
      toast.error('Please fill out the review completely');
      return;
    }

    setLoading(true);
    try {
      const reviewData = {
        productId: product.id,
        rating,
        title,
        comment,
        images
      };
      await apiClient.post('/reviews', reviewData);
      toast.success('Review submitted successfully!');
      if (onReviewSubmitted) onReviewSubmitted();
      onClose();
    } catch (error) {
      toast.error('Failed to submit review');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 backdrop-blur-sm p-4 animate-fade-in">
      <div 
        className="bg-paper rounded-2xl w-full max-w-lg shadow-xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between p-5 border-b border-line shrink-0">
          <h2 className="text-xl font-bold font-display text-ink">Write a Review</h2>
          <button 
            onClick={onClose} 
            className="p-2 text-muted hover:text-ink hover:bg-surface rounded-full transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-5 overflow-y-auto">
          <div className="flex items-center gap-4 mb-6">
            <div className="w-14 h-14 bg-surface rounded-lg border border-line flex-shrink-0 flex items-center justify-center overflow-hidden">
              {product.thumbnail ? (
                <img src={product.thumbnail} alt={product.name} className="w-full h-full object-cover" />
              ) : null}
            </div>
            <div>
              <p className="font-bold text-ink line-clamp-2 leading-tight">{product.name}</p>
              <p className="text-sm text-muted mt-1">Rate this product</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Star Rating */}
            <div className="flex items-center justify-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                  className="p-1 transition-transform hover:scale-110"
                >
                  <Star 
                    size={36} 
                    className={`${(hoverRating || rating) >= star ? 'fill-accent text-accent' : 'text-line-strong'} transition-colors`} 
                  />
                </button>
              ))}
            </div>

            {/* Inputs */}
            <div>
              <label className="block text-sm font-semibold text-ink mb-1.5">Review Title</label>
              <input 
                type="text"
                placeholder="Summarize your experience"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full border border-line rounded-xl px-4 py-3 focus:outline-none focus:border-ink transition-colors bg-surface-2"
                maxLength={100}
                required
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-ink mb-1.5">Detailed Review</label>
              <textarea 
                placeholder="What did you like or dislike? What did you use this product for?"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                className="w-full border border-line rounded-xl px-4 py-3 focus:outline-none focus:border-ink transition-colors bg-surface-2 min-h-[120px] resize-none"
                maxLength={500}
                required
              />
            </div>

            {/* Image Upload */}
            <div>
              <label className="block text-sm font-semibold text-ink mb-1.5">Upload Photos (Optional, max 3)</label>
              <div className="flex flex-wrap gap-3">
                {images.map((img, idx) => (
                  <div key={idx} className="relative w-20 h-20 rounded-xl border border-line overflow-hidden group">
                    <img src={img} alt={`Upload ${idx}`} className="w-full h-full object-cover" />
                    <button 
                      type="button"
                      onClick={() => removeImage(idx)}
                      className="absolute inset-0 bg-ink/50 flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <Trash2 size={20} />
                    </button>
                  </div>
                ))}
                {images.length < 3 && (
                  <label className="w-20 h-20 flex flex-col items-center justify-center border-2 border-dashed border-line-strong rounded-xl text-muted hover:border-ink hover:text-ink transition-colors cursor-pointer bg-surface">
                    <Upload size={20} className="mb-1" />
                    <span className="text-[10px] font-medium uppercase">Upload</span>
                    <input 
                      type="file" 
                      accept="image/jpeg, image/png, image/webp" 
                      className="hidden" 
                      onChange={handleImageChange}
                      multiple
                    />
                  </label>
                )}
              </div>
            </div>

            <button 
              type="submit"
              disabled={loading}
              className="w-full py-4 bg-ink text-paper rounded-xl font-bold hover:bg-ink/90 transition-colors disabled:opacity-50 mt-2"
            >
              {loading ? 'Submitting...' : 'Submit Review'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
