import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ArrowLeft, Send, CheckCircle, AlertCircle } from 'lucide-react';

interface Message {
  id: string;
  sender_id: string;
  sender_name: string;
  content: string;
  created_at: number;
}

interface ChatData {
  id: string;
  item_id: string;
  buyer_id: string;
  seller_id: string;
  status: string;
  item_title?: string;
  item_price?: number;
  type?: string;
}

export default function Chat() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [messages, setMessages] = useState<Message[]>([]);
  const [chatData, setChatData] = useState<ChatData | null>(null);
  const [newMessage, setNewMessage] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchChatData();
    const interval = setInterval(fetchMessages, 3000); // Poll every 3s
    return () => clearInterval(interval);
  }, [id]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const fetchChatData = async () => {
    if (!user) return;
    
    // If admin, try to fetch chat details directly or from admin list?
    // Since we don't have a direct "get chat by id" endpoint that returns metadata easily without joining,
    // let's add a specific endpoint for chat metadata or just be robust.
    // For now, let's try to fetch from user chats first.
    
    let currentChat = null;
    
    if (user.is_admin === 1) {
        // Admin viewing
        const res = await fetch(`/api/admin/chats?adminId=${user.id}`);
        if (res.ok) {
            const chats = await res.json();
            currentChat = chats.find((c: any) => c.id === id);
        }
    } else {
        const res = await fetch(`/api/chats/user/${user.id}`);
        if (res.ok) {
            const chats = await res.json();
            currentChat = chats.find((c: any) => c.id === id);
        }
    }

    if (currentChat) {
        setChatData(currentChat);
    }
    fetchMessages();
  };

  const fetchMessages = async () => {
    const res = await fetch(`/api/chats/${id}/messages`);
    const data = await res.json();
    setMessages(data);
  };

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !user) return;

    await fetch('/api/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: id,
        sender_id: user.id,
        content: newMessage,
      }),
    });
    setNewMessage('');
    fetchMessages();
  };

  const updateStatus = async (status: string) => {
      if (!user) return;
      await fetch(`/api/chats/${id}/status`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status, userId: user.id })
      });
      fetchChatData();
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  if (!chatData || !user) return <div className="p-4 text-white">Загрузка чата...</div>;

  const isBuyer = user.id === chatData.buyer_id;
  const isSeller = user.id === chatData.seller_id;
  const isAdmin = user.is_admin === 1;
  const isSupport = chatData.type === 'support';

  return (
    <div className="flex flex-col h-screen bg-zinc-950 text-white">
      {/* Header */}
      <div className="bg-zinc-900 border-b border-zinc-800 p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link to={isAdmin ? "/admin" : "/chats"} className="p-2 hover:bg-zinc-800 rounded-full">
            <ArrowLeft size={20} />
          </Link>
          <div>
            <h2 className="font-bold text-sm">
                {isSupport ? 'Чат поддержки' : chatData.item_title}
            </h2>
            {!isSupport && (
                <p className="text-xs text-emerald-400 font-mono">{chatData.item_price} Руб.</p>
            )}
            {isSupport && (
                <p className="text-xs text-blue-400 font-mono">С администратором</p>
            )}
          </div>
        </div>
        <div className="text-xs px-3 py-1 rounded-full bg-zinc-800 text-zinc-400 border border-zinc-700">
            {isSupport ? (
                <span className="text-blue-400 font-medium">Поддержка</span>
            ) : (
                <>Статус: <span className="text-white font-medium capitalize">{chatData.status === 'open' ? 'Открыт' : chatData.status === 'completed_by_seller' ? 'Выдан' : 'Завершен'}</span></>
            )}
        </div>
      </div>

      {/* Status Actions (Hide for support) */}
      {!isSupport && (
      <div className="bg-zinc-900/50 p-3 border-b border-zinc-800">
          {isAdmin && (
              <div className="text-center text-sm text-red-400 font-medium mb-2">
                  Режим просмотра администратора
              </div>
          )}
          {chatData.status === 'open' && isSeller && (
              <button 
                onClick={() => updateStatus('completed_by_seller')}
                className="w-full bg-emerald-600/20 text-emerald-400 border border-emerald-600/50 py-2 rounded-lg text-sm font-medium hover:bg-emerald-600/30 transition-colors flex items-center justify-center gap-2"
              >
                  <CheckCircle size={16} />
                  Подтвердить выдачу
              </button>
          )}
          {chatData.status === 'completed_by_seller' && isBuyer && (
              <button 
                onClick={() => updateStatus('completed_by_buyer')}
                className="w-full bg-emerald-600 text-white py-2 rounded-lg text-sm font-medium hover:bg-emerald-500 transition-colors flex items-center justify-center gap-2"
              >
                  <CheckCircle size={16} />
                  Подтвердить получение
              </button>
          )}
          {chatData.status === 'completed_by_seller' && isSeller && (
              <div className="text-center text-sm text-yellow-500 flex items-center justify-center gap-2">
                  <AlertCircle size={16} />
                  Ожидание подтверждения покупателя...
              </div>
          )}
          {chatData.status === 'completed_by_buyer' && (
              <div className="text-center text-sm text-emerald-500 font-medium">
                  Сделка завершена!
              </div>
          )}
      </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg) => {
          const isMe = msg.sender_id === user.id;
          return (
            <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[80%] rounded-2xl px-4 py-2 ${
                isMe 
                  ? 'bg-emerald-600 text-white rounded-tr-none' 
                  : 'bg-zinc-800 text-zinc-200 rounded-tl-none'
              }`}>
                <p className="text-sm">{msg.content}</p>
                <p className="text-[10px] opacity-50 mt-1 text-right">
                  {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <form onSubmit={sendMessage} className="p-4 bg-zinc-900 border-t border-zinc-800 flex gap-2">
        <input
          type="text"
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
          className="flex-1 bg-zinc-800 border border-zinc-700 rounded-full px-4 py-2 text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
          placeholder="Введите сообщение..."
        />
        <button 
          type="submit"
          disabled={!newMessage.trim()}
          className="p-2 bg-emerald-600 text-white rounded-full hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Send size={20} />
        </button>
      </form>
    </div>
  );
}
