import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { motion } from 'motion/react';
import { Plus, Search, Filter, ShoppingCart, User as UserIcon, Shield, LogOut } from 'lucide-react';
import { Link } from 'react-router-dom';
import gamesData from '../games.json';

interface Item {
  id: string;
  title: string;
  price: number;
  image_url: string;
  category: string;
  game: string;
  seller_name: string;
  seller_id: string;
}

export default function Marketplace() {
  const { user } = useAuth();
  const [items, setItems] = useState<Item[]>([]);
  const [category, setCategory] = useState('Все');
  const [game, setGame] = useState('Все');
  const [sort, setSort] = useState('newest');
  const [loading, setLoading] = useState(true);

  const categories = ['Все', 'Предметы', 'Валюта', 'Аккаунты', 'Услуги'];
  const games = ['Все', ...gamesData];

  useEffect(() => {
    fetchItems();
  }, [category, game, sort]);

  const fetchItems = async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (category !== 'Все') params.append('category', category === 'Скины' ? 'Skins' : category === 'Валюта' ? 'Currency' : category === 'Аккаунты' ? 'Accounts' : category === 'Услуги' ? 'Services' : category);
    if (game !== 'Все') params.append('game', game === 'Все' ? 'All' : game);
    
    // Map Russian categories back to English for API if needed, or just use English in DB and map in UI.
    // Let's use English in DB for consistency and map in UI.
    // Actually, let's just stick to English values in DB and map in UI.
    
    // Wait, the previous code used English values directly.
    // Let's map the UI selection to English values for the API.
    
    const categoryMap: Record<string, string> = {
        'Все': 'All',
        'Предметы': 'Skins',
        'Валюта': 'Currency',
        'Аккаунты': 'Accounts',
        'Услуги': 'Services'
    };
    
    // We don't need a game map as the values in games.json are already in English/Universal format
    // and match what is stored in the database.

    const apiCategory = categoryMap[category] || category;
    const apiGame = game === 'Все' ? 'All' : game;

    const apiParams = new URLSearchParams();
    if (apiCategory !== 'All') apiParams.append('category', apiCategory);
    if (apiGame !== 'All') apiParams.append('game', apiGame);

    const res = await fetch(`/api/items?${apiParams.toString()}`);
    let data = await res.json();
    
    // Client-side sorting
    if (sort === 'price_asc') {
      data.sort((a: Item, b: Item) => a.price - b.price);
    } else if (sort === 'price_desc') {
      data.sort((a: Item, b: Item) => b.price - a.price);
    }

    setItems(data);
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-white pb-20">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-zinc-900/80 backdrop-blur-md border-b border-zinc-800 p-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold bg-gradient-to-r from-emerald-400 to-cyan-400 bg-clip-text text-transparent">
              RobloxMarket
            </h1>
          </div>
          
          <div className="flex items-center gap-4">
            {user?.is_admin === 1 && (
              <Link to="/admin" className="p-2 bg-red-500/10 text-red-400 rounded-lg hover:bg-red-500/20">
                <Shield size={20} />
              </Link>
            )}
            <Link to="/create" className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 px-4 py-2 rounded-lg font-medium transition-colors">
              <Plus size={18} />
              <span className="hidden sm:inline">Продать</span>
            </Link>
            <Link to="/profile" className="p-2 bg-zinc-800 rounded-lg hover:bg-zinc-700">
              <UserIcon size={20} />
            </Link>
          </div>
        </div>
      </header>

      {/* Filters */}
      <div className="max-w-7xl mx-auto p-4 space-y-4">
        <div className="flex flex-wrap gap-2 overflow-x-auto pb-2 scrollbar-hide">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
                category === cat 
                  ? 'bg-white text-black' 
                  : 'bg-zinc-900 text-zinc-400 hover:bg-zinc-800'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {category !== 'Все' && (
           <div className="flex flex-wrap gap-2 overflow-x-auto pb-2 scrollbar-hide items-center">
             {games.map((g) => (
               <button
                 key={g}
                 onClick={() => setGame(g)}
                 className={`px-4 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors border ${
                   game === g
                     ? 'border-emerald-500 text-emerald-400 bg-emerald-500/10'
                     : 'border-zinc-800 text-zinc-500 hover:border-zinc-700'
                 }`}
               >
                 {g}
               </button>
             ))}
             <div className="w-px h-6 bg-zinc-800 mx-2" />
             <select
               value={sort}
               onChange={(e) => setSort(e.target.value)}
               className="bg-zinc-900 border border-zinc-800 text-zinc-400 text-xs rounded-lg px-2 py-1.5 outline-none focus:border-emerald-500"
             >
               <option value="newest">Новые</option>
               <option value="price_asc">Цена: Низкая</option>
               <option value="price_desc">Цена: Высокая</option>
             </select>
           </div>
        )}
      </div>

      {/* Grid */}
      <div className="max-w-7xl mx-auto p-4">
        {loading ? (
          <div className="text-center text-zinc-500 py-20">Загрузка...</div>
        ) : items.length === 0 ? (
          <div className="text-center text-zinc-500 py-20">
            <p className="text-lg mb-2">Товары не найдены</p>
            <p className="text-sm">Будьте первым, кто выставит товар!</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {items.map((item) => (
              <Link key={item.id} to={`/item/${item.id}`}>
                <motion.div 
                  whileHover={{ y: -4 }}
                  className="bg-zinc-900 rounded-xl overflow-hidden border border-zinc-800 hover:border-zinc-700 transition-colors group"
                >
                  <div className="aspect-square bg-zinc-800 relative overflow-hidden">
                    <img 
                      src={item.image_url} 
                      alt={item.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-2">
                      <p className="text-xs text-zinc-300 truncate">{item.game}</p>
                    </div>
                  </div>
                  <div className="p-3">
                    <h3 className="font-medium text-sm truncate mb-1">{item.title}</h3>
                    <div className="flex items-center justify-between">
                      <span className="text-emerald-400 font-bold">{item.price} AK</span>
                      <span className="text-xs text-zinc-500 truncate max-w-[60px]">{item.seller_name}</span>
                    </div>
                  </div>
                </motion.div>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Bottom Nav */}
      <nav className="fixed bottom-0 left-0 right-0 bg-zinc-900 border-t border-zinc-800 p-3 flex justify-around items-center z-20">
        <Link to="/" className="flex flex-col items-center text-emerald-500">
          <Search size={24} />
          <span className="text-[10px] mt-1">Рынок</span>
        </Link>
        <Link to="/chats" className="flex flex-col items-center text-zinc-500 hover:text-zinc-300">
          <ShoppingCart size={24} />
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
