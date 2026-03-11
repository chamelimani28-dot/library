import { users, books, borrowings } from "@shared/schema";
import type { User, InsertUser, Book, InsertBook, Borrowing, InsertBorrowing } from "@shared/schema";
import { db } from "./db";
import { eq, desc, sql, ilike, or } from "drizzle-orm";

export interface IStorage {
  // Users
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  getUsers(): Promise<User[]>;

  // Books
  getBook(id: number): Promise<Book | undefined>;
  getBooks(search?: string): Promise<Book[]>;
  createBook(book: InsertBook): Promise<Book>;

  // Borrowings
  getBorrowings(): Promise<(Borrowing & { book: Book; user: User })[]>;
  createBorrowing(borrowing: InsertBorrowing): Promise<Borrowing>;
  returnBook(id: number): Promise<Borrowing | undefined>;

  // Stats
  getDashboardStats(): Promise<{ totalBooks: number; totalIssued: number; totalReturned: number; activeUsers: number }>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async getUsers(): Promise<User[]> {
    return await db.select().from(users);
  }

  async getBook(id: number): Promise<Book | undefined> {
    const [book] = await db.select().from(books).where(eq(books.id, id));
    return book || undefined;
  }

  async getBooks(search?: string): Promise<Book[]> {
    if (search) {
      return await db.select().from(books).where(
        or(
          ilike(books.title, `%${search}%`),
          ilike(books.author, `%${search}%`)
        )
      );
    }
    return await db.select().from(books);
  }

  async createBook(insertBook: InsertBook): Promise<Book> {
    const [book] = await db.insert(books).values({
      ...insertBook,
      qrCode: `QR-${Date.now()}` // Mock QR code generation
    }).returning();
    return book;
  }

  async getBorrowings(): Promise<(Borrowing & { book: Book; user: User })[]> {
    const results = await db.select({
      borrowing: borrowings,
      book: books,
      user: users
    })
    .from(borrowings)
    .innerJoin(books, eq(borrowings.bookId, books.id))
    .innerJoin(users, eq(borrowings.userId, users.id))
    .orderBy(desc(borrowings.borrowDate));

    return results.map(r => ({
      ...r.borrowing,
      book: r.book,
      user: r.user
    }));
  }

  async createBorrowing(insertBorrowing: InsertBorrowing): Promise<Borrowing> {
    const book = await this.getBook(insertBorrowing.bookId);
    if (!book || book.availableCopies <= 0) {
      throw new Error("Book not available");
    }

    await db.update(books)
      .set({ availableCopies: book.availableCopies - 1 })
      .where(eq(books.id, book.id));

    const [borrowing] = await db.insert(borrowings).values({
      ...insertBorrowing,
      status: "borrowed"
    }).returning();
    return borrowing;
  }

  async returnBook(id: number): Promise<Borrowing | undefined> {
    const [borrowing] = await db.select().from(borrowings).where(eq(borrowings.id, id));
    if (!borrowing || borrowing.status === "returned") return undefined;

    const book = await this.getBook(borrowing.bookId);
    if (book) {
      await db.update(books)
        .set({ availableCopies: book.availableCopies + 1 })
        .where(eq(books.id, book.id));
    }

    const [updated] = await db.update(borrowings)
      .set({ status: "returned", returnDate: new Date() })
      .where(eq(borrowings.id, id))
      .returning();
      
    return updated;
  }

  async getDashboardStats(): Promise<{ totalBooks: number; totalIssued: number; totalReturned: number; activeUsers: number }> {
    const allBooks = await db.select().from(books);
    const totalBooks = allBooks.reduce((acc, b) => acc + b.totalCopies, 0);
    
    const allBorrowings = await db.select().from(borrowings);
    const totalIssued = allBorrowings.filter(b => b.status === "borrowed").length;
    const totalReturned = allBorrowings.filter(b => b.status === "returned").length;

    const allUsers = await db.select({ count: sql<number>`count(*)` }).from(users);
    const activeUsers = Number(allUsers[0]?.count || 0);

    return { totalBooks, totalIssued, totalReturned, activeUsers };
  }
}

export const storage = new DatabaseStorage();
