import { FiHome, FiPackage, FiPlus } from 'react-icons/fi';
import DashboardLayout from '../../components/layout/DashboardLayout';

const sellerNav = [
  { to: '/seller', label: 'Dashboard', icon: <FiHome />, end: true },
  { to: '/seller/auctions', label: 'My Auctions', icon: <FiPackage /> },
  { to: '/seller/auctions/new', label: 'Create Auction', icon: <FiPlus /> },
];

const SellerLayout = () => (
  <DashboardLayout role="seller" navItems={sellerNav} title="Seller Dashboard" />
);

export default SellerLayout;
