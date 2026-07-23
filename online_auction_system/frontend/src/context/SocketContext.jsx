import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { getSocket, connectSocket } from '../services/socket';
import { useAuth } from './AuthContext';
import { notificationAPI } from '../services/api';

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const fetchNotifications = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const { data } = await notificationAPI.getAll({ limit: 20 });
      setNotifications(data.data);
      setUnreadCount(data.unreadCount);
    } catch {
      // silent
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) return;

    const socket = connectSocket();
    fetchNotifications();

    socket.on('notification', (notification) => {
      setNotifications((prev) => [notification, ...prev]);
      setUnreadCount((prev) => prev + 1);
    });

    socket.on('newBid', (data) => {
      window.dispatchEvent(new CustomEvent('auction:bid', { detail: data }));
    });

    socket.on('auctionFinalized', (data) => {
      window.dispatchEvent(new CustomEvent('auction:ended', { detail: data }));
    });

    return () => {
      socket.off('notification');
      socket.off('newBid');
      socket.off('auctionFinalized');
    };
  }, [isAuthenticated, fetchNotifications]);

  const markAsRead = async (id) => {
    await notificationAPI.markAsRead(id);
    setNotifications((prev) =>
      prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
    );
    setUnreadCount((prev) => Math.max(0, prev - 1));
  };

  const markAllAsRead = async () => {
    await notificationAPI.markAllAsRead();
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
  };

  return (
    <SocketContext.Provider
      value={{
        notifications,
        unreadCount,
        fetchNotifications,
        markAsRead,
        markAllAsRead,
        socket: getSocket(),
      }}
    >
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) throw new Error('useSocket must be used within SocketProvider');
  return context;
};

export default SocketContext;
