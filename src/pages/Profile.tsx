import { useAuth } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { LogOut, Copy, User as UserIcon, Check, ArrowLeft, ShoppingBag, MessageCircle } from 'lucide-react';
import { useState, useEffect } from 'react';

export default function Profile() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [copied, setCopied] = useState(false);

  if (!user) {
    navigate('/login');
    return null;
  }

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const copyId = () => {
    navigator.clipboard.writeText(user.id);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleTopUp = () => {
      alert("Договоритесь с этим админом - он поможет получить AK");
      window.open('https://t.me/Slaviandos_9', '_blank');
  };

  const handleWithdraw = () => {
      if (balance < 100) {
          alert("Вывести деньги можно только если баланс больше 100 рублей");
          return;
      }
      alert("Договоритесь с этим админом - он поможет вывести деньги");
      window.open('https://t.me/Slaviandos_9', '_blank');
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-white pb-20">
      <header className="bg-zinc-900 border-b border-zinc-800 p-4 flex items-center gap-4">
        <Link to="/" className="p-2 hover:bg-zinc-800 rounded-full">
            <ArrowLeft size={20} />
        </Link>
        <h1 className="text-xl font-bold">Профиль</h1>
      </header>

      <div className="p-4 flex flex-col items-center pt-10">
        <div className="w-full max-w-md bg-zinc-900 rounded-2xl border border-zinc-800 p-8 text-center relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-24 bg-gradient-to-b from-emerald-900/20 to-transparent" />
          
          <div className="relative z-10 w-24 h-24 bg-zinc-800 rounded-full mx-auto mb-4 flex items-center justify-center border-4 border-zinc-950 shadow-xl">
            <UserIcon size={40} className="text-zinc-400" />
          </div>

          <h1 className="text-2xl font-bold mb-1">{user.nickname}</h1>
          <div className="flex items-center justify-center gap-2 mb-6">
            <span className="text-xs font-mono text-zinc-500 bg-zinc-950 px-2 py-1 rounded border border-zinc-800">
              {user.id}
            </span>
            <button onClick={copyId} className="text-zinc-500 hover:text-white transition-colors">
              {copied ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
            </button>
          </div>

          <div className="space-y-3">
            {user.is_admin === 1 && (
              <div className="bg-red-500/10 text-red-400 py-2 px-4 rounded-lg text-sm font-bold border border-red-500/20">
                АДМИНИСТРАТОР
              </div>
            )}
            
            <button 
              onClick={handleLogout}
              className="w-full bg-zinc-800 hover:bg-zinc-700 text-white py-3 rounded-xl font-medium transition-colors flex items-center justify-center gap-2"
            >
              <LogOut size={18} />
              Выйти
            </button>
          </div>
        </div>
        
        <div className="mt-8 text-center text-zinc-600 text-sm">
          <p>RobloxMarket v1.0</p>
        </div>
      </div>

      <nav className="fixed bottom-0 left-0 right-0 bg-zinc-900 border-t border-zinc-800 p-3 flex justify-around items-center z-20">
        <Link to="/" className="flex flex-col items-center text-zinc-500 hover:text-zinc-300">
          <ShoppingBag size={24} />
          <span className="text-[10px] mt-1">Рынок</span>
        </Link>
        <Link to="/chats" className="flex flex-col items-center text-zinc-500 hover:text-zinc-300">
          <MessageCircle size={24} />
          <span className="text-[10px] mt-1">Заказы</span>
        </Link>
        <Link to="/profile" className="flex flex-col items-center text-emerald-500">
          <UserIcon size={24} />
          <span className="text-[10px] mt-1">Профиль</span>
        </Link>
      </nav>
    </div>
  );
}
