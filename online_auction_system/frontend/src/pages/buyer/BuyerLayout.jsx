import { FiHome, FiHeart, FiActivity, FiShoppingBag } from 'react-icons/fi';
import DashboardLayout from '../../components/layout/DashboardLayout';

const buyerNav = [
  { to: '/buyer', label: 'Dashboard', icon: <FiHome />, end: true },
  { to: '/buyer/bids', label: 'My Bids', icon: <FiActivity /> },
  { to: '/buyer/wishlist', label: 'Wishlist', icon: <FiHeart /> },
  { to: '/buyer/orders', label: 'Orders', icon: <FiShoppingBag /> },
];

const BuyerLayout = () => (
  <DashboardLayout role="buyer" navItems={buyerNav} title="Buyer Dashboard" />
);

export default BuyerLayout;
