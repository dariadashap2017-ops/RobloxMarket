import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { Shield, Check, X, Trash2, Ban, User, MessageSquare, LogOut } from 'lucide-react';

interface PendingItem {
  id: string;
  title: string;
  price: number;
  image_url: string;
  seller_name: string;
  seller_id: string;
  description: string;
  status: string;
  secret_code?: string;
}

interface AdminChat {
    id: string;
    item_title: string;
    buyer_name: string;
    seller_name: string;
    status: string;
    type?: string;
    buyer_id: string;
}

export default function AdminPanel() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [items, setItems] = useState<PendingItem[]>([]);
  const [chats, setChats] = useState<AdminChat[]>([]);
  const [loading, setLoading] = useState(true);
  const [reason, setReason] = useState('');
  const [deleteReason, setDeleteReason] = useState('');
  const [selectedItem, setSelectedItem] = useState<string | null>(null);
  const [selectedDeleteItem, setSelectedDeleteItem] = useState<string | null>(null);
  const [banUserId, setBanUserId] = useState('');
  const [balanceUserId, setBalanceUserId] = useState('');
  const [balanceAmount, setBalanceAmount] = useState('');
  const [activeTab, setActiveTab] = useState<'items' | 'chats' | 'users' | 'support'>('items');
  const [itemFilter, setItemFilter] = useState<'pending' | 'approved' | 'all'>('pending');

  useEffect(() => {
    if (!user || user.is_admin !== 1) {
      navigate('/');
      return;
    }
    fetchItems();
    fetchChats();
  }, [user, itemFilter]);

  const fetchItems = async () => {
    setLoading(true);
    // Fetch items based on filter
    let url = '/api/items';
    if (itemFilter !== 'all') {
        url += `?status=${itemFilter}`;
    }
    const res = await fetch(url);
    const data = await res.json();
    setItems(data);
    setLoading(false);
  };

  const fetchChats = async () => {
      if (!user) return;
      const res = await fetch(`/api/admin/chats?adminId=${user.id}`);
      const data = await res.json();
      setChats(data);
  };

  const handleAction = async (id: string, status: 'approved' | 'rejected') => {
    if (status === 'rejected' && !reason) {
      alert('Пожалуйста, укажите причину отказа');
      return;
    }

    await fetch(`/api/items/${id}/status`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        adminId: user?.id,
        status,
        reason: status === 'rejected' ? reason : null,
      }),
    });
    
    setReason('');
    setSelectedItem(null);
    fetchItems();
  };

  const handleDelete = async (id: string) => {
      if (!deleteReason) {
          alert('Пожалуйста, укажите причину удаления');
          return;
      }
      if (!confirm('Вы уверены, что хотите удалить этот товар?')) return;
      
      await fetch(`/api/items/${id}`, {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ adminId: user?.id, reason: deleteReason })
      });
      
      setDeleteReason('');
      setSelectedDeleteItem(null);
      fetchItems();
  };

  const handleBan = async () => {
      if (!banUserId) return;
      if (!confirm(`Забанить пользователя ${banUserId}?`)) return;

      const res = await fetch(`/api/users/${banUserId}/ban`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ adminId: user?.id })
      });
      
      if (res.ok) {
          alert('Пользователь забанен');
          setBanUserId('');
      } else {
          alert('Не удалось забанить пользователя');
      }
  };

  const handleExit = () => {
      navigate('/');
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-white p-4 pb-20">
      <header className="flex items-center justify-between mb-8 border-b border-zinc-800 pb-4">
        <div className="flex items-center gap-3">
            <Shield className="text-red-500" size={32} />
            <h1 className="text-2xl font-bold">Админ панель</h1>
        </div>
        <button 
            onClick={handleExit}
            className="flex items-center gap-2 bg-zinc-800 hover:bg-zinc-700 px-4 py-2 rounded-lg transition-colors"
        >
            <LogOut size={18} />
            В меню
        </button>
      </header>
      
      <div className="flex gap-4 mb-6 overflow-x-auto pb-2">
          <button 
            onClick={() => setActiveTab('items')}
            className={`px-4 py-2 rounded-lg font-medium whitespace-nowrap ${activeTab === 'items' ? 'bg-emerald-600 text-white' : 'bg-zinc-900 text-zinc-400'}`}
          >
              Товары
          </button>
          <button 
            onClick={() => setActiveTab('chats')}
            className={`px-4 py-2 rounded-lg font-medium whitespace-nowrap ${activeTab === 'chats' ? 'bg-emerald-600 text-white' : 'bg-zinc-900 text-zinc-400'}`}
          >
              Чаты ({chats.length})
          </button>
          <button 
            onClick={() => setActiveTab('users')}
            className={`px-4 py-2 rounded-lg font-medium whitespace-nowrap ${activeTab === 'users' ? 'bg-emerald-600 text-white' : 'bg-zinc-900 text-zinc-400'}`}
          >
              Пользователи
          </button>
          <button 
            onClick={() => setActiveTab('support')}
            className={`px-4 py-2 rounded-lg font-medium whitespace-nowrap ${activeTab === 'support' ? 'bg-emerald-600 text-white' : 'bg-zinc-900 text-zinc-400'}`}
          >
              Поддержка
          </button>
      </div>

      <div className="grid gap-8">
        {/* Pending Items */}
        {activeTab === 'items' && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold flex items-center gap-2">
                <Check className="text-emerald-500" />
                Управление товарами
            </h2>
            <div className="flex bg-zinc-900 rounded-lg p-1 border border-zinc-800">
                <button
                    onClick={() => setItemFilter('pending')}
                    className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${itemFilter === 'pending' ? 'bg-zinc-800 text-white' : 'text-zinc-500 hover:text-zinc-300'}`}
                >
                    На проверке
                </button>
                <button
                    onClick={() => setItemFilter('approved')}
                    className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${itemFilter === 'approved' ? 'bg-zinc-800 text-white' : 'text-zinc-500 hover:text-zinc-300'}`}
                >
                    Активные
                </button>
                <button
                    onClick={() => setItemFilter('all')}
                    className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${itemFilter === 'all' ? 'bg-zinc-800 text-white' : 'text-zinc-500 hover:text-zinc-300'}`}
                >
                    Все
                </button>
            </div>
          </div>
          
          <div className="space-y-4">
            {loading ? (
              <p className="text-zinc-500">Загрузка...</p>
            ) : items.length === 0 ? (
              <p className="text-zinc-500">Нет товаров.</p>
            ) : (
              items.map((item) => (
                <div key={item.id} className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
                  <div className="flex gap-4 mb-4">
                    <img src={item.image_url} alt={item.title} className="w-20 h-20 object-cover rounded-lg bg-zinc-800" />
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-bold">{item.title}</h3>
                        <span className={`text-[10px] px-2 py-0.5 rounded border ${
                            item.status === 'approved' ? 'border-emerald-500/30 text-emerald-400 bg-emerald-500/10' :
                            item.status === 'rejected' ? 'border-red-500/30 text-red-400 bg-red-500/10' :
                            'border-yellow-500/30 text-yellow-400 bg-yellow-500/10'
                        }`}>
                            {item.status === 'approved' ? 'Активен' : item.status === 'rejected' ? 'Отклонен' : 'На проверке'}
                        </span>
                      </div>
                      <p className="text-emerald-400 font-mono">${item.price}</p>
                      <p className="text-xs text-zinc-500">Продавец: {item.seller_name} ({item.seller_id})</p>
                      <p className="text-xs text-yellow-500 font-mono mt-1">Код: {item.secret_code || 'N/A'}</p>
                      <p className="text-sm text-zinc-400 mt-1 line-clamp-2">{item.description}</p>
                    </div>
                  </div>
                  
                  <div className="flex gap-2 flex-wrap">
                    {item.status === 'pending' && (
                        <>
                            <button 
                              onClick={() => handleAction(item.id, 'approved')}
                              className="flex-1 bg-emerald-600/20 text-emerald-400 hover:bg-emerald-600/30 py-2 rounded-lg text-sm font-medium transition-colors"
                            >
                              Одобрить
                            </button>
                            <button 
                              onClick={() => setSelectedItem(selectedItem === item.id ? null : item.id)}
                              className="flex-1 bg-red-500/20 text-red-400 hover:bg-red-500/30 py-2 rounded-lg text-sm font-medium transition-colors"
                            >
                              Отклонить
                            </button>
                        </>
                    )}
                    <button 
                      onClick={() => setSelectedDeleteItem(selectedDeleteItem === item.id ? null : item.id)}
                      className="flex-1 bg-zinc-800 text-zinc-400 hover:bg-zinc-700 py-2 rounded-lg text-sm font-medium transition-colors"
                    >
                      <Trash2 size={16} className="mx-auto" />
                    </button>
                  </div>

                  {selectedItem === item.id && (
                    <div className="mt-3 animate-in fade-in slide-in-from-top-2">
                      <input
                        type="text"
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        placeholder="Причина отказа..."
                        className="w-full bg-zinc-800 border border-zinc-700 rounded-lg p-2 text-sm mb-2 outline-none focus:border-red-500"
                      />
                      <button 
                        onClick={() => handleAction(item.id, 'rejected')}
                        className="w-full bg-red-600 text-white py-2 rounded-lg text-sm font-medium hover:bg-red-500"
                      >
                        Подтвердить отказ
                      </button>
                    </div>
                  )}

                  {selectedDeleteItem === item.id && (
                    <div className="mt-3 animate-in fade-in slide-in-from-top-2">
                      <input
                        type="text"
                        value={deleteReason}
                        onChange={(e) => setDeleteReason(e.target.value)}
                        placeholder="Причина удаления..."
                        className="w-full bg-zinc-800 border border-zinc-700 rounded-lg p-2 text-sm mb-2 outline-none focus:border-red-500"
                      />
                      <button 
                        onClick={() => handleDelete(item.id)}
                        className="w-full bg-red-600 text-white py-2 rounded-lg text-sm font-medium hover:bg-red-500"
                      >
                        Подтвердить удаление
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
        )}

        {/* Chats */}
        {activeTab === 'chats' && (
            <div>
                <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
                    <MessageSquare className="text-blue-400" />
                    Все чаты
                </h2>
                <div className="space-y-3">
                    {chats.map(chat => (
                        <Link key={chat.id} to={`/chat/${chat.id}`} className="block">
                            <div className="bg-zinc-900 p-4 rounded-xl border border-zinc-800 hover:border-zinc-700 transition-colors flex items-center justify-between">
                                <div>
                                    <h3 className="font-medium">{chat.item_title}</h3>
                                    <p className="text-xs text-zinc-500">
                                        {chat.buyer_name} ↔ {chat.seller_name}
                                    </p>
                                </div>
                                <span className="text-xs px-2 py-1 rounded bg-zinc-800 text-zinc-400">
                                    {chat.status}
                                </span>
                            </div>
                        </Link>
                    ))}
                </div>
            </div>
        )}

        {/* User Management */}
        {activeTab === 'users' && (
        <div className="space-y-6">
          <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
            <User className="text-blue-500" />
            Управление пользователями
          </h2>
          
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6">
            <h3 className="font-medium mb-4">Забанить по ID</h3>
            <div className="flex gap-2">
              <input
                type="text"
                value={banUserId}
                onChange={(e) => setBanUserId(e.target.value)}
                placeholder="Введите ID пользователя"
                className="flex-1 bg-zinc-800 border border-zinc-700 rounded-lg p-3 outline-none focus:border-red-500"
              />
              <button 
                onClick={handleBan}
                className="bg-red-600 hover:bg-red-500 text-white px-6 rounded-lg font-medium transition-colors flex items-center gap-2"
              >
                <Ban size={18} />
                Бан
              </button>
            </div>
            <p className="text-xs text-zinc-500 mt-2">
              Забаненные пользователи не смогут войти. Действие необратимо (через UI).
            </p>
          </div>
        </div>
        )}

        {/* Support Chats */}
        {activeTab === 'support' && (
            <div>
                <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
                    <MessageSquare className="text-blue-400" />
                    Чат поддержки
                </h2>
                <div className="space-y-3">
                    {chats.filter(c => c.type === 'support').map(chat => (
                        <Link key={chat.id} to={`/chat/${chat.id}`} className="block">
                            <div className="bg-zinc-900 p-4 rounded-xl border border-zinc-800 hover:border-zinc-700 transition-colors flex items-center justify-between">
                                <div>
                                    <h3 className="font-medium">Чат с {chat.buyer_name}</h3>
                                    <p className="text-xs text-zinc-500">
                                        ID: {chat.buyer_id}
                                    </p>
                                </div>
                                <span className="text-xs px-2 py-1 rounded bg-zinc-800 text-zinc-400">
                                    Поддержка
                                </span>
                            </div>
                        </Link>
                    ))}
                    {chats.filter(c => c.type === 'support').length === 0 && (
                        <p className="text-zinc-500">Нет обращений в поддержку.</p>
                    )}
                </div>
            </div>
        )}
      </div>
    </div>
  );
}
