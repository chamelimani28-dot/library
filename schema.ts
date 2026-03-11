import { pgTable, text, serial, integer, boolean, timestamp, varchar } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { relations } from "drizzle-orm";

export const books = pgTable("books", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  author: text("author").notNull(),
  isbn: text("isbn").notNull().unique(),
  description: text("description").notNull(),
  coverImage: text("cover_image"),
  totalCopies: integer("total_copies").notNull().default(1),
  availableCopies: integer("available_copies").notNull().default(1),
  qrCode: text("qr_code"),
});

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  role: text("role").notNull().default("member"), // admin, member
});

export const borrowings = pgTable("borrowings", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  bookId: integer("book_id").notNull().references(() => books.id),
  borrowDate: timestamp("borrow_date").defaultNow().notNull(),
  returnDate: timestamp("return_date"),
  status: text("status").notNull().default("borrowed"), // borrowed, returned
});

// Relations
export const booksRelations = relations(books, ({ many }) => ({
  borrowings: many(borrowings),
}));

export const usersRelations = relations(users, ({ many }) => ({
  borrowings: many(borrowings),
}));

export const borrowingsRelations = relations(borrowings, ({ one }) => ({
  book: one(books, {
    fields: [borrowings.bookId],
    references: [books.id],
  }),
  user: one(users, {
    fields: [borrowings.userId],
    references: [users.id],
  }),
}));

export const insertBookSchema = createInsertSchema(books).omit({ id: true });
export const insertUserSchema = createInsertSchema(users).omit({ id: true });
export const insertBorrowingSchema = createInsertSchema(borrowings).omit({ id: true, borrowDate: true, status: true });

export type Book = typeof books.$inferSelect;
export type InsertBook = z.infer<typeof insertBookSchema>;

export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;

export type Borrowing = typeof borrowings.$inferSelect;
export type InsertBorrowing = z.infer<typeof insertBorrowingSchema>;
