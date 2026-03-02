import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Link, useNavigate } from 'react-router-dom';
import { MessageCircle, ShoppingBag, User as UserIcon, LifeBuoy } from 'lucide-react';

interface ChatPreview {
  id: string;
  item_title: string;
  item_price: number;
  buyer_name: string;
  seller_name: string;
  buyer_id: string;
  seller_id: string;
  status: string;
  created_at: number;
  type?: string;
}

export default function ChatList() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [chats, setChats] = useState<ChatPreview[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) fetchChats();
  }, [user]);

  const fetchChats = async () => {
    if (!user) return;
    try {
      const res = await fetch(`/api/chats/user/${user.id}`);
      if (!res.ok) throw new Error('Failed to fetch chats');
      const data = await res.json();
      if (Array.isArray(data)) {
        setChats(data);
      } else {
        setChats([]);
      }
    } catch (e) {
      console.error(e);
      setChats([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSupportClick = async () => {
      // Check if support chat exists in loaded chats
      const existingSupport = chats.find(c => c.type === 'support');
      if (existingSupport) {
          navigate(`/chat/${existingSupport.id}`);
          return;
      }

      // Create new support chat
      try {
          const res = await fetch('/api/support/chat', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ userId: user?.id })
          });
          if (!res.ok) throw new Error('Failed to create chat');
          const data = await res.json();
          navigate(`/chat/${data.id}`);
      } catch (e) {
          console.error('Failed to create support chat', e);
      }
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-white pb-20">
      <header className="bg-zinc-900 border-b border-zinc-800 p-4">
        <h1 className="text-xl font-bold">Мои заказы и чаты</h1>
      </header>

      <div className="p-4 space-y-3">
        {/* Support Chat Button - Always Visible */}
        <div 
            onClick={handleSupportClick}
            className="bg-zinc-900 p-4 rounded-xl border border-zinc-800 hover:border-zinc-700 transition-colors flex items-center justify-between cursor-pointer"
        >
            <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-500/10 rounded-lg text-blue-400">
                    <LifeBuoy size={24} />
                </div>
                <div>
                    <h3 className="font-medium mb-1 text-blue-400">Чат поддержки</h3>
                    <p className="text-xs text-zinc-500">Написать администратору</p>
                </div>
            </div>
            <div className="text-right">
                <span className="text-xs px-2 py-1 rounded-full border border-blue-500/30 text-blue-400 bg-blue-500/10">
                    Поддержка
                </span>
            </div>
        </div>

        {loading ? (
          <div className="text-center text-zinc-500">Загрузка...</div>
        ) : chats.filter(c => c.type !== 'support').length === 0 ? (
          <div className="text-center text-zinc-500 py-10">
            <ShoppingBag size={48} className="mx-auto mb-4 opacity-20" />
            <p>Нет активных заказов</p>
          </div>
        ) : (
          chats.filter(c => c.type !== 'support').map((chat) => (
            <Link key={chat.id} to={`/chat/${chat.id}`}>
              <div className="bg-zinc-900 p-4 rounded-xl border border-zinc-800 hover:border-zinc-700 transition-colors flex items-center justify-between">
                <div>
                  <h3 className="font-medium mb-1">{chat.item_title}</h3>
                  <p className="text-xs text-zinc-500">
                    с <span className="text-zinc-300">{user?.id === chat.buyer_id ? chat.seller_name : chat.buyer_name}</span>
                  </p>
                </div>
                <div className="text-right">
                  <span className={`text-xs px-2 py-1 rounded-full border ${
                    chat.status === 'open' ? 'border-blue-500/30 text-blue-400 bg-blue-500/10' :
                    chat.status === 'completed_by_seller' ? 'border-yellow-500/30 text-yellow-400 bg-yellow-500/10' :
                    'border-emerald-500/30 text-emerald-400 bg-emerald-500/10'
                  }`}>
                    {chat.status === 'open' ? 'Открыт' : chat.status === 'completed_by_seller' ? 'Выдан' : 'Завершен'}
                  </span>
                </div>
              </div>
            </Link>
          ))
        )}
      </div>

      <nav className="fixed bottom-0 left-0 right-0 bg-zinc-900 border-t border-zinc-800 p-3 flex justify-around items-center z-20">
        <Link to="/" className="flex flex-col items-center text-zinc-500 hover:text-zinc-300">
          <ShoppingBag size={24} />
          <span className="text-[10px] mt-1">Рынок</span>
        </Link>
        <Link to="/chats" className="flex flex-col items-center text-emerald-500">
          <MessageCircle size={24} />
          <span className="text-[10px] mt-1">Заказы</span>
        </Link>
        <Link to="/profile" className="flex flex-col items-center text-zinc-500 hover:text-zinc-300">
          <UserIcon size={24} />
          <span className="text-[10px] mt-1">Профиль</span>
        </Link>
      </nav>
    </div>
  );
}
