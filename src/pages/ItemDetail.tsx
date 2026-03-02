import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ArrowLeft, ShieldCheck, MessageCircle } from 'lucide-react';

interface ItemDetail {
  id: string;
  title: string;
  description: string;
  price: number;
  image_url: string;
  category: string;
  game: string;
  seller_name: string;
  seller_id: string;
  status: string;
}

export default function ItemDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [item, setItem] = useState<ItemDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [secretCode, setSecretCode] = useState('');

  useEffect(() => {
    fetchItem();
  }, [id]);

  const fetchItem = async () => {
    try {
      const res = await fetch(`/api/items/${id}`);
      if (!res.ok) throw new Error('Item not found');
      const data = await res.json();
      setItem(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleBuyClick = () => {
      if (!user) return alert('Please login first');
      setShowModal(true);
  };

  const handleGetCode = async () => {
      // Create support chat and navigate
      try {
          const res = await fetch('/api/support/chat', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ userId: user?.id })
          });
          const data = await res.json();
          navigate(`/chat/${data.id}`);
      } catch (e) {
          console.error(e);
          alert('Ошибка при создании чата с поддержкой');
      }
  };

  const handleConfirmBuy = async () => {
    if (!item || !user) return;

    try {
      const res = await fetch(`/api/items/${item.id}/buy`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          buyer_id: user.id,
          secret_code: secretCode
        }),
      });
      
      if (!res.ok) {
          const err = await res.json();
          throw new Error(err.error || 'Failed to purchase');
      }

      const data = await res.json();
      alert('Товар куплен!');
      navigate(`/chat/${data.chatId}`);
    } catch (err: any) {
      console.error(err);
      alert(err.message || 'Не удалось купить товар');
    }
  };

  if (loading) return <div className="min-h-screen bg-zinc-950 flex items-center justify-center text-white">Загрузка...</div>;
  if (!item) return <div className="min-h-screen bg-zinc-950 flex items-center justify-center text-white">Товар не найден</div>;

  return (
    <div className="min-h-screen bg-zinc-950 text-white pb-24 relative">
      <div className="relative h-96 bg-zinc-900">
        <img src={item.image_url} alt={item.title} className="w-full h-full object-cover" />
        <Link to="/" className="absolute top-4 left-4 p-2 bg-black/50 backdrop-blur-md rounded-full text-white hover:bg-black/70 transition-colors">
          <ArrowLeft size={24} />
        </Link>
        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-zinc-950 to-transparent h-32" />
      </div>

      <div className="max-w-3xl mx-auto px-4 -mt-12 relative z-10">
        <div className="flex items-start justify-between mb-4">
          <div>
            <div className="flex gap-2 mb-2">
              <span className="px-3 py-1 bg-zinc-800 rounded-full text-xs font-medium text-zinc-400">{item.category}</span>
              <span className="px-3 py-1 bg-emerald-900/30 text-emerald-400 rounded-full text-xs font-medium border border-emerald-900/50">{item.game}</span>
            </div>
            <h1 className="text-3xl font-bold mb-2">{item.title}</h1>
            <div className="flex items-center gap-2 text-zinc-400 text-sm">
              <span>Продавец</span>
              <span className="text-white font-medium">{item.seller_name}</span>
              <ShieldCheck size={14} className="text-emerald-500" />
            </div>
          </div>
          <div className="text-right">
            <div className="text-3xl font-bold text-emerald-400">{item.price} AK</div>
          </div>
        </div>

        <div className="bg-zinc-900 rounded-2xl p-6 border border-zinc-800 mb-6">
          <h3 className="text-lg font-semibold mb-3">Описание</h3>
          <p className="text-zinc-400 whitespace-pre-wrap leading-relaxed">{item.description}</p>
        </div>

        {/* Action Bar */}
        <div className="fixed bottom-0 left-0 right-0 bg-zinc-900 border-t border-zinc-800 p-4 z-20">
          <div className="max-w-3xl mx-auto flex gap-4">
            {user?.id === item.seller_id ? (
               <button disabled className="w-full bg-zinc-800 text-zinc-500 font-bold py-3 rounded-xl cursor-not-allowed">
                 Это ваш товар
               </button>
            ) : (
              <button 
                onClick={handleBuyClick}
                className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 rounded-xl transition-colors shadow-lg shadow-emerald-900/20 flex items-center justify-center gap-2"
              >
                <MessageCircle size={20} />
                Купить и связаться с продавцом
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Secret Code Modal */}
      {showModal && (
          <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
              <div className="bg-zinc-900 rounded-2xl border border-zinc-800 p-6 max-w-sm w-full animate-in fade-in zoom-in duration-200">
                  <h3 className="text-xl font-bold mb-4 text-center">Введите секретный код</h3>
                  <p className="text-zinc-400 text-sm text-center mb-6">
                      Для покупки этого товара требуется секретный код. Вы можете получить его у администратора.
                  </p>
                  
                  <input 
                      type="text" 
                      value={secretCode}
                      onChange={(e) => setSecretCode(e.target.value)}
                      placeholder="Введите код"
                      className="w-full bg-zinc-800 border border-zinc-700 rounded-lg p-3 mb-4 outline-none focus:border-emerald-500 text-center font-mono uppercase tracking-widest"
                  />

                  <div className="space-y-3">
                      <button 
                          onClick={handleConfirmBuy}
                          className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 rounded-xl transition-colors"
                      >
                          Подтвердить
                      </button>
                      <button 
                          onClick={handleGetCode}
                          className="w-full bg-blue-600/20 text-blue-400 hover:bg-blue-600/30 font-bold py-3 rounded-xl transition-colors border border-blue-500/30"
                      >
                          Получить код для покупки
                      </button>
                      <button 
                          onClick={() => setShowModal(false)}
                          className="w-full bg-zinc-800 hover:bg-zinc-700 text-zinc-400 font-medium py-3 rounded-xl transition-colors"
                      >
                          Отмена
                      </button>
                  </div>
              </div>
          </div>
      )}
    </div>
  );
}
