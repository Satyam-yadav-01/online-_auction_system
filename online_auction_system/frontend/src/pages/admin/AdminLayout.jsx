import { FiHome, FiUsers, FiPackage, FiGrid, FiCreditCard, FiBarChart2 } from 'react-icons/fi';
import DashboardLayout from '../../components/layout/DashboardLayout';

const adminNav = [
  { to: '/admin', label: 'Dashboard', icon: <FiHome />, end: true },
  { to: '/admin/users', label: 'Users', icon: <FiUsers /> },
  { to: '/admin/auctions', label: 'Auctions', icon: <FiPackage /> },
  { to: '/admin/categories', label: 'Categories', icon: <FiGrid /> },
  { to: '/admin/payments', label: 'Payments', icon: <FiCreditCard /> },
  { to: '/admin/reports', label: 'Reports', icon: <FiBarChart2 /> },
];

const AdminLayout = () => (
  <DashboardLayout role="admin" navItems={adminNav} title="Admin Dashboard" />
);

export default AdminLayout;
