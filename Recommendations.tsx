import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { BookCard } from "@/components/BookCard";
import { useAiRecommend } from "@/hooks/use-ai";
import { Sparkles, Loader2, ArrowRight } from "lucide-react";
import { useEffect } from "react";
import { motion } from "framer-motion";

export default function Recommendations() {
  const { mutate: getRecommendations, data, isPending } = useAiRecommend();

  useEffect(() => {
    // Automatically fetch recommendations on mount
    getRecommendations();
  }, [getRecommendations]);

  return (
    <DashboardLayout>
      <div className="mb-10 text-center max-w-2xl mx-auto">
        <div className="inline-flex items-center justify-center p-3 bg-accent/20 text-accent rounded-2xl mb-6 shadow-[0_0_30px_rgba(176,38,255,0.3)]">
          <Sparkles className="w-8 h-8" />
        </div>
        <h1 className="text-4xl md:text-5xl font-display font-bold text-foreground mb-4">
          Smart <span className="neon-text">Recommendations</span>
        </h1>
        <p className="text-lg text-muted-foreground">
          Our AI engine analyzes your library patterns and trending genres to suggest books you might want to add to the collection.
        </p>
      </div>

      {isPending ? (
        <div className="flex flex-col items-center justify-center py-20 space-y-6">
          <div className="relative">
            <div className="w-20 h-20 border-4 border-accent/20 border-t-accent rounded-full animate-spin"></div>
            <div className="absolute inset-0 border-4 border-primary/20 border-b-primary rounded-full animate-spin-reverse"></div>
          </div>
          <p className="text-accent animate-pulse font-medium">Neural networks analyzing trends...</p>
        </div>
      ) : (
        <div className="space-y-8">
          {data?.message && (
            <div className="glass-panel p-6 border-accent/20 rounded-2xl flex items-start gap-4">
              <Sparkles className="w-6 h-6 text-accent flex-shrink-0" />
              <p className="text-lg text-white/90">{data.message}</p>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {data?.recommendations?.map((book, i) => (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                key={i}
              >
                <div className="relative group h-full">
                  <div className="absolute -inset-1 bg-gradient-to-r from-primary to-accent rounded-2xl blur opacity-25 group-hover:opacity-75 transition duration-500"></div>
                  <div className="relative h-full">
                    <BookCard book={{...book, id: i, totalCopies: 0, availableCopies: 0}} />
                  </div>
                </div>
              </motion.div>
            ))}
          </div>

          {!data?.recommendations?.length && !isPending && (
             <div className="text-center py-10">
               <button 
                onClick={() => getRecommendations()}
                className="px-6 py-3 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors inline-flex items-center gap-2"
               >
                 Try Again <ArrowRight className="w-4 h-4" />
               </button>
             </div>
          )}
        </div>
      )}
    </DashboardLayout>
  );
}
