import { useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { BookCard } from "@/components/BookCard";
import { useBooks, useCreateBook } from "@/hooks/use-books";
import { useAiSearch } from "@/hooks/use-ai";
import { Search, Mic, Plus, Loader2, Sparkles } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { motion, AnimatePresence } from "framer-motion";
import { useToast } from "@/hooks/use-toast";

export default function Books() {
  const [searchTerm, setSearchTerm] = useState("");
  const { data: books, isLoading } = useBooks(searchTerm || undefined);
  const { mutate: createBook, isPending: isCreating } = useCreateBook();
  const { mutateAsync: aiSearch, isPending: isAiSearching } = useAiSearch();
  const { toast } = useToast();

  const [isVoiceActive, setIsVoiceActive] = useState(false);
  const [aiResults, setAiResults] = useState<typeof books>(null);
  const [aiMessage, setAiMessage] = useState("");

  const handleVoiceSearch = async () => {
    setIsVoiceActive(true);
    setAiResults(null);
    setAiMessage("");
    
    // Simulate voice listening
    setTimeout(async () => {
      setSearchTerm("Show me books about artificial intelligence");
      setIsVoiceActive(false);
      
      try {
        const result = await aiSearch("Show me books about artificial intelligence");
        setAiResults(result.results);
        setAiMessage(result.message);
      } catch (e) {
        toast({ title: "AI Search failed", variant: "destructive" });
      }
    }, 2000);
  };

  const handleCreateSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    createBook({
      title: formData.get("title") as string,
      author: formData.get("author") as string,
      isbn: formData.get("isbn") as string,
      description: formData.get("description") as string,
      totalCopies: Number(formData.get("copies")),
      availableCopies: Number(formData.get("copies")),
    }, {
      onSuccess: () => {
        toast({ title: "Book created successfully" });
        (e.target as HTMLFormElement).reset();
      }
    });
  };

  const displayBooks = aiResults || books;

  return (
    <DashboardLayout>
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
        <div>
          <h1 className="text-4xl font-display font-bold text-foreground mb-2 flex items-center gap-3">
            Intelligent Library
          </h1>
          <p className="text-muted-foreground">Search, browse, and manage the collection.</p>
        </div>

        <Dialog>
          <DialogTrigger asChild>
            <button className="neon-button px-6 py-3 rounded-xl font-semibold bg-white/5 border border-white/10 text-white shadow-lg flex items-center gap-2 hover:-translate-y-0.5">
              <Plus className="w-5 h-5" />
              Add Book
            </button>
          </DialogTrigger>
          <DialogContent className="glass-panel border-white/20 sm:max-w-xl text-foreground">
            <DialogHeader>
              <DialogTitle className="text-2xl font-display mb-4">Add New Book</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreateSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-muted-foreground">Title</label>
                  <input required name="title" className="w-full px-4 py-3 rounded-xl bg-background border border-white/10 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all" placeholder="Neuromancer" />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-muted-foreground">Author</label>
                  <input required name="author" className="w-full px-4 py-3 rounded-xl bg-background border border-white/10 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all" placeholder="William Gibson" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-muted-foreground">ISBN</label>
                  <input required name="isbn" className="w-full px-4 py-3 rounded-xl bg-background border border-white/10 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all" placeholder="978-0-441-56959-5" />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-muted-foreground">Copies</label>
                  <input required type="number" min="1" name="copies" defaultValue="1" className="w-full px-4 py-3 rounded-xl bg-background border border-white/10 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all" />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-muted-foreground">Description</label>
                <textarea required name="description" rows={3} className="w-full px-4 py-3 rounded-xl bg-background border border-white/10 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all resize-none" placeholder="A brief synopsis..."></textarea>
              </div>
              <button disabled={isCreating} type="submit" className="w-full py-4 rounded-xl font-bold bg-gradient-to-r from-primary to-blue-600 text-white shadow-lg shadow-primary/25 hover:shadow-xl hover:shadow-primary/40 transition-all mt-4 disabled:opacity-50">
                {isCreating ? <Loader2 className="w-5 h-5 animate-spin mx-auto" /> : "Save Book to Library"}
              </button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="glass-panel p-2 rounded-2xl border-white/10 flex flex-col md:flex-row gap-2 mb-8 relative z-20">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
          <input 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by title, author, or keyword..."
            className="w-full pl-12 pr-4 py-4 rounded-xl bg-transparent border-none focus:outline-none text-foreground placeholder:text-muted-foreground"
          />
        </div>
        <button 
          onClick={handleVoiceSearch}
          className={`px-6 py-4 rounded-xl flex items-center justify-center gap-3 font-medium transition-all duration-300 ${
            isVoiceActive 
              ? 'bg-accent text-white shadow-[0_0_30px_rgba(176,38,255,0.6)] animate-pulse' 
              : 'bg-white/5 hover:bg-white/10 text-foreground border border-white/5'
          }`}
        >
          {isVoiceActive ? <Loader2 className="w-5 h-5 animate-spin" /> : <Mic className="w-5 h-5" />}
          <span className="hidden sm:inline">{isVoiceActive ? "Listening..." : "Voice Search"}</span>
        </button>
      </div>

      <AnimatePresence>
        {aiMessage && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="mb-8 p-6 rounded-2xl bg-gradient-to-r from-primary/10 to-accent/10 border border-primary/20 backdrop-blur-md flex items-start gap-4"
          >
            <Sparkles className="w-6 h-6 text-primary flex-shrink-0 mt-1" />
            <div>
              <h3 className="text-lg font-display font-bold text-white mb-1">AI Assistant</h3>
              <p className="text-primary-100">{aiMessage}</p>
            </div>
            <button onClick={() => { setAiResults(null); setAiMessage(""); setSearchTerm(""); }} className="ml-auto text-sm underline text-muted-foreground hover:text-white">
              Clear Results
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {isLoading || isAiSearching ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-10 h-10 text-primary animate-spin" />
        </div>
      ) : displayBooks?.length === 0 ? (
        <div className="text-center py-20 glass-panel rounded-2xl border-dashed">
          <BookOpen className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
          <h3 className="text-xl font-bold text-foreground">No books found</h3>
          <p className="text-muted-foreground mt-2">Try adjusting your search query or add a new book.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {displayBooks?.map(book => (
            <BookCard key={book.id} book={book} />
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
