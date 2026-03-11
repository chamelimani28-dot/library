import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

async function seedDatabase() {
  const users = await storage.getUsers();
  if (users.length === 0) {
    await storage.createUser({ username: "admin", password: "password", role: "admin" });
    await storage.createUser({ username: "john_doe", password: "password", role: "member" });
  }

  const books = await storage.getBooks();
  if (books.length === 0) {
    await storage.createBook({
      title: "The Design of Everyday Things",
      author: "Don Norman",
      isbn: "978-0465050659",
      description: "A primer on how design serves as the communication between object and user.",
      totalCopies: 5,
      availableCopies: 5,
      coverImage: "https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&q=80&w=800",
    });
    await storage.createBook({
      title: "Clean Code",
      author: "Robert C. Martin",
      isbn: "978-0132350884",
      description: "A Handbook of Agile Software Craftsmanship.",
      totalCopies: 3,
      availableCopies: 3,
      coverImage: "https://images.unsplash.com/photo-1555664424-778a1e5e1b48?auto=format&fit=crop&q=80&w=800",
    });
    const b3 = await storage.createBook({
      title: "Dune",
      author: "Frank Herbert",
      isbn: "978-0441172719",
      description: "Set on the desert planet Arrakis, Dune is the story of the boy Paul Atreides.",
      totalCopies: 4,
      availableCopies: 3,
      coverImage: "https://images.unsplash.com/photo-1541963463532-d68292c34b19?auto=format&fit=crop&q=80&w=800",
    });
    
    const admin = await storage.getUserByUsername("admin");
    if (admin) {
      await storage.createBorrowing({ userId: admin.id, bookId: b3.id });
    }
  }
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  // Dashboard
  app.get(api.dashboard.stats.path, async (req, res) => {
    try {
      const stats = await storage.getDashboardStats();
      res.json(stats);
    } catch (err) {
      res.status(500).json({ message: "Failed to fetch stats" });
    }
  });

  // Books
  app.get(api.books.list.path, async (req, res) => {
    const search = req.query.search as string;
    const books = await storage.getBooks(search);
    res.json(books);
  });

  app.get(api.books.get.path, async (req, res) => {
    const book = await storage.getBook(Number(req.params.id));
    if (!book) return res.status(404).json({ message: "Book not found" });
    res.json(book);
  });

  app.post(api.books.create.path, async (req, res) => {
    try {
      const input = api.books.create.input.parse(req.body);
      const book = await storage.createBook(input);
      res.status(201).json(book);
    } catch (err) {
      if (err instanceof z.ZodError) {
        res.status(400).json({ message: err.errors[0].message, field: err.errors[0].path.join('.') });
      } else {
        res.status(500).json({ message: "Failed to create book" });
      }
    }
  });

  // Users
  app.get(api.users.list.path, async (req, res) => {
    const users = await storage.getUsers();
    res.json(users);
  });

  app.post(api.users.create.path, async (req, res) => {
    try {
      const input = api.users.create.input.parse(req.body);
      const user = await storage.createUser(input);
      res.status(201).json(user);
    } catch (err) {
      if (err instanceof z.ZodError) {
        res.status(400).json({ message: err.errors[0].message, field: err.errors[0].path.join('.') });
      } else {
        res.status(500).json({ message: "Failed to create user" });
      }
    }
  });

  // Borrowings
  app.get(api.borrowings.list.path, async (req, res) => {
    const borrowings = await storage.getBorrowings();
    res.json(borrowings);
  });

  app.post(api.borrowings.create.path, async (req, res) => {
    try {
      const input = api.borrowings.create.input.parse(req.body);
      const borrowing = await storage.createBorrowing(input);
      res.status(201).json(borrowing);
    } catch (err: any) {
      if (err instanceof z.ZodError) {
        res.status(400).json({ message: err.errors[0].message, field: err.errors[0].path.join('.') });
      } else {
        res.status(400).json({ message: err.message || "Failed to borrow book" });
      }
    }
  });

  app.post(api.borrowings.returnBook.path, async (req, res) => {
    try {
      const borrowing = await storage.returnBook(Number(req.params.id));
      if (!borrowing) return res.status(404).json({ message: "Borrowing not found or already returned" });
      res.json(borrowing);
    } catch (err) {
      res.status(500).json({ message: "Failed to return book" });
    }
  });

  // AI
  app.post(api.ai.search.path, async (req, res) => {
    try {
      const { query } = api.ai.search.input.parse(req.body);
      
      const response = await openai.chat.completions.create({
        model: "gpt-5.2",
        messages: [
          { role: "system", content: "You are an AI library assistant. Based on the user's natural language query, extract the main keywords to search our database of books." },
          { role: "user", content: query }
        ]
      });

      const extractedQuery = response.choices[0].message.content || query;
      const allBooks = await storage.getBooks();
      
      // Simple client-side like filtering for demonstration
      const results = allBooks.filter(b => 
        b.title.toLowerCase().includes(extractedQuery.toLowerCase()) || 
        b.author.toLowerCase().includes(extractedQuery.toLowerCase()) ||
        b.description.toLowerCase().includes(extractedQuery.toLowerCase())
      );

      res.json({
        message: `Found ${results.length} books based on your search.`,
        results: results.length > 0 ? results : allBooks.slice(0, 3) // Return some books if no exact match
      });
    } catch (err) {
      console.error("AI Search Error:", err);
      // Fallback
      const books = await storage.getBooks();
      res.json({ message: "Fallback search", results: books });
    }
  });

  app.post(api.ai.recommend.path, async (req, res) => {
    try {
      const { bookId } = api.ai.recommend.input.parse(req.body);
      const allBooks = await storage.getBooks();
      
      if (allBooks.length === 0) {
        return res.json({ message: "No books available for recommendation.", recommendations: [] });
      }

      let prompt = "Suggest 3 books from our collection. Here is our collection: " + allBooks.map(b => `${b.id}: ${b.title} by ${b.author}`).join(", ");
      
      if (bookId) {
        const book = await storage.getBook(bookId);
        if (book) {
          prompt += `\nThe user is currently looking at '${book.title}'. Suggest similar books from the collection. Provide only a JSON array of book IDs like [1, 2, 3].`;
        }
      } else {
        prompt += `\nSuggest 3 popular or trending books. Provide only a JSON array of book IDs like [1, 2, 3].`;
      }

      const response = await openai.chat.completions.create({
        model: "gpt-5.2",
        messages: [
          { role: "system", content: "You are a smart book recommendation engine." },
          { role: "user", content: prompt }
        ],
        response_format: { type: "json_object" }
      });

      let recommendedIds: number[] = [];
      try {
        const parsed = JSON.parse(response.choices[0].message.content || '{"recommendations":[]}');
        recommendedIds = Array.isArray(parsed) ? parsed : (parsed.recommendations || parsed.ids || []);
      } catch(e) {
        console.error("Failed to parse recommendations:", e);
      }

      const recommendations = allBooks.filter(b => recommendedIds.includes(b.id));

      res.json({
        message: "Here are some books you might like:",
        recommendations: recommendations.length > 0 ? recommendations : allBooks.slice(0, 3)
      });
    } catch (err) {
      console.error("AI Recommend Error:", err);
      const books = await storage.getBooks();
      res.json({ message: "Here are some books you might like (fallback):", recommendations: books.slice(0, 3) });
    }
  });

  // Run seed
  seedDatabase().catch(console.error);

  return httpServer;
}
