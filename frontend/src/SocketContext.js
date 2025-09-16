import React, { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import axios from 'axios';

const SocketContext = createContext(null);

export const useSocket = () => useContext(SocketContext);

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const [userId, setUserId] = useState(null);
  const token = localStorage.getItem('token');

  useEffect(() => {
    if (!token) return;
    const fetchMe = async () => {
      try {
        const res = await axios.get('http://localhost:5000/api/user/me', { headers: { Authorization: `Bearer ${token}` } });
        setUserId(res.data.id);
      } catch {
        setUserId(null);
      }
    };
    fetchMe();
  }, [token]);

  useEffect(() => {
    if (!userId) return;
    const sock = io('http://localhost:5000');
    setSocket(sock);
    sock.emit('join', userId);
    return () => { sock.disconnect(); };
  }, [userId]);

  return (
    <SocketContext.Provider value={socket}>
      {children}
    </SocketContext.Provider>
  );
};
