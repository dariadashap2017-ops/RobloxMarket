import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import fs from 'fs';
import multer from 'multer';
import { v4 as uuidv4 } from 'uuid';
import { initDb } from './server/db';
import db from './server/db';
import cors from 'cors';

// Ensure uploads directory exists
const uploadDir = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir);
}

// Configure Multer
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  },
});
const upload = multer({ storage: storage });

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());
  app.use(cors());

  // Serve uploaded files
  app.use('/uploads', express.static(uploadDir));

  // Initialize DB
  initDb();

  // --- API Routes ---

  // Auth
  app.post('/api/auth/register', (req, res) => {
    const { nickname } = req.body;
    if (!nickname) return res.status(400).json({ error: 'Nickname required' });

    try {
      const existing = db.prepare('SELECT * FROM users WHERE nickname = ?').get(nickname);
      if (existing) {
        if (existing.password) return res.status(400).json({ error: 'Cannot register as admin' });
        return res.json(existing); // Auto-login if exists and not admin
      }

      const id = uuidv4();
      db.prepare('INSERT INTO users (id, nickname, created_at) VALUES (?, ?, ?)').run(id, nickname, Date.now());
      const user = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
      res.json(user);
    } catch (e) {
      res.status(500).json({ error: 'Database error' });
    }
  });

  app.post('/api/auth/login', (req, res) => {
    const { nickname, password } = req.body;
    const user = db.prepare('SELECT * FROM users WHERE nickname = ?').get(nickname);

    if (!user) return res.status(404).json({ error: 'User not found' });
    
    if (user.is_admin && user.password !== password) {
      return res.status(401).json({ error: 'Invalid password for admin' });
    }

    if (user.is_banned) {
      return res.status(403).json({ error: 'User is banned' });
    }

    res.json(user);
  });

  // Users
  app.get('/api/users/:id', (req, res) => {
    const user = db.prepare('SELECT id, nickname, is_admin, is_banned, created_at FROM users WHERE id = ?').get(req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(user);
  });

  // Support Chat
  app.post('/api/support/chat', (req, res) => {
      const { userId } = req.body;
      
      // Get the actual admin ID from the database
      const admin = db.prepare('SELECT id FROM users WHERE is_admin = 1').get();
      if (!admin) {
          return res.status(500).json({ error: 'Admin not found' });
      }
      const adminId = admin.id;

      // Check if support chat exists
      let chat = db.prepare("SELECT * FROM chats WHERE buyer_id = ? AND seller_id = ? AND type = 'support'").get(userId, adminId);
      
      if (!chat) {
          const id = uuidv4();
          db.prepare("INSERT INTO chats (id, buyer_id, seller_id, type, created_at) VALUES (?, ?, ?, 'support', ?)").run(
              id, userId, adminId, Date.now()
          );
          chat = { id };
      }
      
      res.json({ id: chat.id });
  });

  app.post('/api/items/:id/buy', (req, res) => {
      const { buyer_id, secret_code } = req.body;
      const itemId = req.params.id;

      const item = db.prepare('SELECT * FROM items WHERE id = ?').get(itemId);
      if (!item) return res.status(404).json({ error: 'Item not found' });
      
      if (item.status === 'sold') return res.status(400).json({ error: 'Item already sold' });
      if (item.seller_id === buyer_id) return res.status(400).json({ error: 'Cannot buy your own item' });

      // Verify Secret Code
      if (!secret_code || secret_code.trim() !== item.secret_code) {
          return res.status(403).json({ error: 'Invalid secret code' });
      }

      const buyer = db.prepare('SELECT * FROM users WHERE id = ?').get(buyer_id);
      if (!buyer) return res.status(404).json({ error: 'Buyer not found' });

      // Transaction
      const purchase = db.transaction(() => {
          // Mark item as sold
          db.prepare("UPDATE items SET status = 'sold' WHERE id = ?").run(itemId);

          // Create chat if not exists
          let chat = db.prepare("SELECT * FROM chats WHERE item_id = ? AND buyer_id = ? AND type = 'item'").get(itemId, buyer_id);
          if (!chat) {
              const chatId = uuidv4();
              db.prepare("INSERT INTO chats (id, item_id, buyer_id, seller_id, type, created_at) VALUES (?, ?, ?, ?, 'item', ?)").run(
                  chatId, itemId, buyer_id, item.seller_id, Date.now()
              );
              chat = { id: chatId };
          }
          return chat;
      });

      try {
          const chat = purchase();
          res.json({ success: true, chatId: chat.id });
      } catch (e) {
          console.error('Purchase transaction failed:', e);
          res.status(500).json({ error: 'Transaction failed' });
      }
  });

  app.post('/api/users/:id/ban', (req, res) => {
    const { adminId } = req.body;
    const admin = db.prepare('SELECT * FROM users WHERE id = ? AND is_admin = 1').get(adminId);
    if (!admin) return res.status(403).json({ error: 'Unauthorized' });

    db.prepare('UPDATE users SET is_banned = 1 WHERE id = ?').run(req.params.id);
    res.json({ success: true });
  });

  // Items
  app.post('/api/items', upload.single('image'), (req, res) => {
    const { seller_id, title, description, price, category, game } = req.body;
    const file = req.file;

    if (!file) return res.status(400).json({ error: 'Image required' });

    const id = uuidv4();
    const imageUrl = `/uploads/${file.filename}`;
    const secretCode = Math.random().toString(36).substring(2, 8).toUpperCase();

    db.prepare(`
      INSERT INTO items (id, seller_id, title, description, price, image_url, category, game, secret_code, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, seller_id, title, description, price, imageUrl, category, game, secretCode, Date.now());

    res.json({ success: true, id });
  });

  app.get('/api/items', (req, res) => {
    const { category, game, status, seller_id } = req.query;
    let query = 'SELECT items.*, users.nickname as seller_name FROM items JOIN users ON items.seller_id = users.id WHERE 1=1';
    const params = [];

    if (status) {
      query += ' AND status = ?';
      params.push(status);
    } else {
       // Default to approved if not specified, unless filtering by seller (e.g. for profile)
       if (!seller_id) {
           query += " AND status = 'approved'";
       }
    }

    // Exclude deleted items
    query += ' AND (is_deleted IS NULL OR is_deleted = 0)';

    if (category) {
      query += ' AND category = ?';
      params.push(category);
    }
    if (game) {
      query += ' AND game = ?';
      params.push(game);
    }
    if (seller_id) {
        query += ' AND seller_id = ?';
        params.push(seller_id);
    }

    query += ' ORDER BY created_at DESC';

    const items = db.prepare(query).all(...params);
    res.json(items);
  });

  app.get('/api/items/:id', (req, res) => {
    const item = db.prepare('SELECT items.*, users.nickname as seller_name FROM items JOIN users ON items.seller_id = users.id WHERE items.id = ?').get(req.params.id);
    if (!item) return res.status(404).json({ error: 'Item not found' });
    res.json(item);
  });

  app.post('/api/items/:id/status', (req, res) => {
    const { adminId, status, reason } = req.body;
    const admin = db.prepare('SELECT * FROM users WHERE id = ? AND is_admin = 1').get(adminId);
    if (!admin) return res.status(403).json({ error: 'Unauthorized' });

    db.prepare('UPDATE items SET status = ?, rejection_reason = ? WHERE id = ?').run(status, reason || null, req.params.id);
    res.json({ success: true });
  });

  app.delete('/api/items/:id', (req, res) => {
      const { adminId, reason } = req.body;
      const admin = db.prepare('SELECT * FROM users WHERE id = ? AND is_admin = 1').get(adminId);
      if (!admin) return res.status(403).json({ error: 'Unauthorized' });
      
      // Soft delete
      db.prepare('UPDATE items SET is_deleted = 1, deletion_reason = ? WHERE id = ?').run(reason || 'No reason provided', req.params.id);
      res.json({ success: true });
  });

  // Admin: Get all chats
  app.get('/api/admin/chats', (req, res) => {
      const { adminId } = req.query;
      const admin = db.prepare('SELECT * FROM users WHERE id = ? AND is_admin = 1').get(adminId);
      if (!admin) return res.status(403).json({ error: 'Unauthorized' });

      const chats = db.prepare(`
        SELECT chats.*, items.title as item_title, items.price as item_price, 
        buyer.nickname as buyer_name, seller.nickname as seller_name 
        FROM chats 
        LEFT JOIN items ON chats.item_id = items.id 
        LEFT JOIN users as buyer ON chats.buyer_id = buyer.id
        LEFT JOIN users as seller ON chats.seller_id = seller.id
        ORDER BY chats.created_at DESC
      `).all();
      res.json(chats);
  });

  // Chats
  app.post('/api/chats', (req, res) => {
    const { buyer_id, item_id } = req.body;
    
    // Check if chat exists
    const existing = db.prepare('SELECT * FROM chats WHERE buyer_id = ? AND item_id = ?').get(buyer_id, item_id);
    if (existing) return res.json(existing);

    const item = db.prepare('SELECT * FROM items WHERE id = ?').get(item_id);
    if (!item) return res.status(404).json({ error: 'Item not found' });

    const id = uuidv4();
    db.prepare("INSERT INTO chats (id, item_id, buyer_id, seller_id, type, created_at) VALUES (?, ?, ?, ?, 'item', ?)").run(
      id, item_id, buyer_id, item.seller_id, Date.now()
    );
    
    // Mark item as sold/reserved? For now let's just keep it simple. 
    // Maybe we don't mark it sold until confirmed? 
    // Prompt says "Buy button opens chat". So it's not sold yet.

    res.json({ id });
  });

  app.get('/api/chats/user/:userId', (req, res) => {
    const chats = db.prepare(`
      SELECT chats.*, items.title as item_title, items.price as item_price, 
      buyer.nickname as buyer_name, seller.nickname as seller_name 
      FROM chats 
      LEFT JOIN items ON chats.item_id = items.id 
      LEFT JOIN users as buyer ON chats.buyer_id = buyer.id
      LEFT JOIN users as seller ON chats.seller_id = seller.id
      WHERE chats.buyer_id = ? OR chats.seller_id = ?
      ORDER BY chats.created_at DESC
    `).all(req.params.userId, req.params.userId);
    res.json(chats);
  });

  app.get('/api/chats/:id/messages', (req, res) => {
    const messages = db.prepare(`
      SELECT messages.*, users.nickname as sender_name 
      FROM messages 
      JOIN users ON messages.sender_id = users.id 
      WHERE chat_id = ? 
      ORDER BY created_at ASC
    `).all(req.params.id);
    res.json(messages);
  });

  app.post('/api/messages', (req, res) => {
    const { chat_id, sender_id, content } = req.body;
    const id = uuidv4();
    db.prepare('INSERT INTO messages (id, chat_id, sender_id, content, created_at) VALUES (?, ?, ?, ?, ?)').run(
      id, chat_id, sender_id, content, Date.now()
    );
    res.json({ success: true });
  });

  app.post('/api/chats/:id/status', (req, res) => {
      const { status, userId } = req.body; // status: 'completed_by_seller', 'completed_by_buyer'
      const chat = db.prepare('SELECT * FROM chats WHERE id = ?').get(req.params.id);
      
      if (!chat) return res.status(404).json({error: "Chat not found"});

      if (status === 'completed_by_seller') {
          if (chat.seller_id !== userId) return res.status(403).json({error: "Only seller can confirm delivery"});
          db.prepare("UPDATE chats SET status = 'completed_by_seller' WHERE id = ?").run(req.params.id);
      } else if (status === 'completed_by_buyer') {
          if (chat.buyer_id !== userId) return res.status(403).json({error: "Only buyer can confirm receipt"});
           db.prepare("UPDATE chats SET status = 'completed_by_buyer' WHERE id = ?").run(req.params.id);
           // Also mark item as sold
           db.prepare("UPDATE items SET status = 'sold' WHERE id = ?").run(chat.item_id);
      }

      res.json({success: true});
  });

  // Reviews
  app.post('/api/reviews', (req, res) => {
      const { item_id, reviewer_id, target_user_id, rating, comment } = req.body;
      const id = uuidv4();
      db.prepare('INSERT INTO reviews (id, item_id, reviewer_id, target_user_id, rating, comment, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)').run(
          id, item_id, reviewer_id, target_user_id, rating, comment, Date.now()
      );
      res.json({success: true});
  });


  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { 
        middlewareMode: true,
        hmr: false // Explicitly disable HMR to prevent WebSocket errors
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
