import { io } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

let socket = null;

export const getSocket = () => {
  if (!socket) {
    const token = localStorage.getItem('token');
    socket = io(SOCKET_URL, {
      auth: { token },
      autoConnect: false,
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });
  }
  return socket;
};

export const connectSocket = () => {
  const s = getSocket();
  if (!s.connected) {
    s.auth = { token: localStorage.getItem('token') };
    s.connect();
  }
  return s;
};

export const disconnectSocket = () => {
  if (socket?.connected) {
    socket.disconnect();
  }
};

export const joinAuction = (auctionId) => {
  const s = connectSocket();
  s.emit('joinAuction', auctionId);
  return s;
};

export const leaveAuction = (auctionId) => {
  const s = getSocket();
  s.emit('leaveAuction', auctionId);
};

export const placeBidSocket = (auctionId, amount) => {
  const s = connectSocket();
  s.emit('placeBid', { auctionId, amount });
  return s;
};
