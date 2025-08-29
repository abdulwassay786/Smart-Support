import { useState } from 'preact/hooks';
import { StarIcon } from './Icons';
import '../styles/RatingComponent.css';

const RatingComponent = ({ onSubmitRating, isSubmitting = false, onCancel }) => {
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [showCommentField, setShowCommentField] = useState(false);

  const handleStarClick = (starRating) => {
    setRating(starRating);
    // Show comment field after selecting any rating
    setShowCommentField(true);
  };

  const handleStarHover = (starRating) => {
    setHoverRating(starRating);
  };

  const handleStarLeave = () => {
    setHoverRating(0);
  };

  const handleSubmit = () => {
    if (rating > 0) {
      onSubmitRating({
        rating,
        comment: comment.trim()
      });
    }
  };

  const handleSkip = () => {
    if (onCancel) {
      onCancel();
    }
  };

  const getRatingText = (rating) => {
    switch (rating) {
      case 1: return 'Very Poor';
      case 2: return 'Poor';
      case 3: return 'Average';
      case 4: return 'Good';
      case 5: return 'Excellent';
      default: return 'Rate your experience';
    }
  };

  const displayRating = hoverRating || rating;

  return (
    <div className="rating-component">
      <div className="rating-header">
        <h3>Rate Your Experience</h3>
        <p>How was your chat support experience?</p>
      </div>

      <div className="rating-stars-container">
        <div className="rating-stars">
          {[1, 2, 3, 4, 5].map((starValue) => (
            <button
              key={starValue}
              className={`star-button ${starValue <= displayRating ? 'active' : ''}`}
              onClick={() => handleStarClick(starValue)}
              onMouseEnter={() => handleStarHover(starValue)}
              onMouseLeave={handleStarLeave}
              disabled={isSubmitting}
              title={getRatingText(starValue)}
            >
              <StarIcon filled={starValue <= displayRating} />
            </button>
          ))}
        </div>
        <div className="rating-text">
          {getRatingText(displayRating)}
        </div>
      </div>

      {(showCommentField || comment) && (
        <div className="rating-comment-section">
          <label htmlFor="rating-comment" className="comment-label">
            {rating <= 3 ? 'Tell us how we can improve:' : 'Additional feedback (optional):'}
          </label>
          <textarea
            id="rating-comment"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Your feedback helps us improve our service..."
            maxLength={500}
            disabled={isSubmitting}
            rows={3}
            className="rating-comment-input"
          />
          <div className="comment-character-count">
            {comment.length}/500
          </div>
        </div>
      )}

      <div className="rating-actions">
        <button
          className="rating-skip-button"
          onClick={handleSkip}
          disabled={isSubmitting}
        >
          Skip
        </button>
        
        
        <button
          className="rating-submit-button"
          onClick={handleSubmit}
          disabled={rating === 0 || isSubmitting}
        >
          {isSubmitting ? (
            <>
              <div className="button-spinner" />
              <span>Submitting...</span>
            </>
          ) : (
            'Submit Rating'
          )}
        </button>
      </div>
    </div>
  );
};

export default RatingComponent;
