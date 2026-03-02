import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Upload } from 'lucide-react';

import gamesData from '../games.json';

export default function CreateItem() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState('Skins');
  const [game, setGame] = useState(gamesData[0]);
  const [image, setImage] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setImage(file);
      setPreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!image || !user) return;

    setLoading(true);
    const formData = new FormData();
    formData.append('seller_id', user.id);
    formData.append('title', title);
    formData.append('description', description);
    formData.append('price', price);
    formData.append('category', category);
    formData.append('game', game);
    formData.append('image', image);

    try {
      const res = await fetch('/api/items', {
        method: 'POST',
        body: formData,
      });
      
      if (res.ok) {
        navigate('/');
      } else {
        alert('Failed to create item');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-white p-4 pb-20">
      <div className="max-w-xl mx-auto">
        <div className="flex items-center gap-4 mb-6">
          <button onClick={() => navigate(-1)} className="p-2 bg-zinc-900 rounded-full">
            <ArrowLeft size={20} />
          </button>
          <h1 className="text-xl font-bold">Продать товар</h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Image Upload */}
          <div className="relative aspect-video bg-zinc-900 rounded-xl border-2 border-dashed border-zinc-800 flex items-center justify-center overflow-hidden group hover:border-emerald-500/50 transition-colors">
            {preview ? (
              <img src={preview} alt="Preview" className="w-full h-full object-cover" />
            ) : (
              <div className="text-center text-zinc-500">
                <Upload className="mx-auto mb-2" size={32} />
                <p className="text-sm">Нажмите, чтобы загрузить фото</p>
              </div>
            )}
            <input 
              type="file" 
              accept="image/*" 
              onChange={handleImageChange} 
              className="absolute inset-0 opacity-0 cursor-pointer"
              required
            />
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm text-zinc-400 mb-1">Название</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-3 focus:border-emerald-500 outline-none"
                placeholder="Например: Neon Dragon"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-zinc-400 mb-1">Категория</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-3 focus:border-emerald-500 outline-none"
                >
                  {['Skins', 'Currency', 'Accounts', 'Services'].map(c => (
                    <option key={c} value={c}>{c === 'Skins' ? 'Предметы' : c === 'Currency' ? 'Валюта' : c === 'Accounts' ? 'Аккаунты' : 'Услуги'}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm text-zinc-400 mb-1">Игра</label>
                <select
                  value={game}
                  onChange={(e) => setGame(e.target.value)}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-3 focus:border-emerald-500 outline-none"
                >
                  {gamesData.map(g => (
                    <option key={g} value={g}>{g}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm text-zinc-400 mb-1">Цена (Руб.)</label>
              <input
                type="number"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-3 focus:border-emerald-500 outline-none"
                placeholder="0"
                step="1"
                required
              />
            </div>

            <div>
              <label className="block text-sm text-zinc-400 mb-1">Описание</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-3 focus:border-emerald-500 outline-none h-32 resize-none"
                placeholder="Опишите ваш товар..."
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-4 rounded-xl transition-colors shadow-lg shadow-emerald-900/20 disabled:opacity-50"
          >
            {loading ? 'Создание...' : 'Отправить на проверку'}
          </button>
          <p className="text-center text-xs text-zinc-500">
            Ваш товар появится после одобрения администратором.
          </p>
        </form>
      </div>
    </div>
  );
}
