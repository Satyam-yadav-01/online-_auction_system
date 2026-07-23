import { FiStar } from 'react-icons/fi';
import { FaStar, FaStarHalfAlt } from 'react-icons/fa';

const StarRating = ({ rating, max = 5, size = 16, interactive = false, onChange }) => {
  const stars = [];
  for (let i = 1; i <= max; i++) {
    const filled = rating >= i;
    const half = !filled && rating >= i - 0.5;
    stars.push(
      <button
        key={i}
        type="button"
        disabled={!interactive}
        onClick={() => interactive && onChange?.(i)}
        className={`${interactive ? 'cursor-pointer hover:scale-110' : 'cursor-default'} transition-transform`}
      >
        {filled ? (
          <FaStar size={size} className="text-yellow-400" />
        ) : half ? (
          <FaStarHalfAlt size={size} className="text-yellow-400" />
        ) : (
          <FiStar size={size} className="text-gray-300" />
        )}
      </button>
    );
  }
  return <div className="flex items-center gap-0.5">{stars}</div>;
};

export default StarRating;
