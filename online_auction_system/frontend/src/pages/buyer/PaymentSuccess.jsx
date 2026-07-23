import { useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { paymentAPI } from '../../services/api';
import toast from 'react-hot-toast';

const PaymentSuccess = () => {
  const [params] = useSearchParams();
  const sessionId = params.get('session_id');

  useEffect(() => {
    if (sessionId) {
      paymentAPI.confirmStripe(sessionId)
        .then(() => toast.success('Payment confirmed!'))
        .catch(() => toast.error('Payment confirmation failed'));
    }
  }, [sessionId]);

  return (
    <div className="min-h-[60vh] flex items-center justify-center px-4">
      <div className="card p-8 text-center max-w-md">
        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <span className="text-3xl">✓</span>
        </div>
        <h2 className="text-2xl font-bold mb-2">Payment Successful!</h2>
        <p className="text-gray-600 mb-6">Your payment has been processed successfully.</p>
        <div className="flex gap-4 justify-center">
          <Link to="/buyer/orders" className="btn-primary">View Orders</Link>
          <Link to="/auctions" className="btn-secondary">Browse More</Link>
        </div>
      </div>
    </div>
  );
};

export default PaymentSuccess;
