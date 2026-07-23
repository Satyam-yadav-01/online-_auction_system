import useCountdown from '../../hooks/useCountdown';

const CountdownTimer = ({ endTime, size = 'md', onExpire }) => {
  const timeLeft = useCountdown(endTime);

  if (!timeLeft) return null;

  if (timeLeft.expired) {
    if (onExpire) onExpire();
    return (
      <div className="text-red-600 font-semibold">
        Auction Ended
      </div>
    );
  }

  const sizeClasses = {
    sm: 'text-sm',
    md: 'text-base',
    lg: 'text-xl',
  };

  const isUrgent = timeLeft.total < 3600000;

  return (
    <div className={`font-mono font-bold ${sizeClasses[size]} ${isUrgent ? 'text-red-600 animate-pulse-slow' : 'text-primary-700'}`}>
      {timeLeft.days > 0 && <span>{timeLeft.days}d </span>}
      <span>{String(timeLeft.hours).padStart(2, '0')}:</span>
      <span>{String(timeLeft.minutes).padStart(2, '0')}:</span>
      <span>{String(timeLeft.seconds).padStart(2, '0')}</span>
    </div>
  );
};

export default CountdownTimer;
