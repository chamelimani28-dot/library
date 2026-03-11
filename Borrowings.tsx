import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { useBorrowings, useCreateBorrowing, useReturnBook } from "@/hooks/use-borrowings";
import { useBooks } from "@/hooks/use-books";
import { useUsers } from "@/hooks/use-users";
import { Activity, Plus, Loader2, Calendar, CornerUpLeft } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";

export default function Borrowings() {
  const { data: borrowings, isLoading } = useBorrowings();
  const { data: books } = useBooks();
  const { data: users } = useUsers();
  const { mutate: createBorrowing, isPending: isCreating } = useCreateBorrowing();
  const { mutate: returnBook, isPending: isReturning } = useReturnBook();
  const { toast } = useToast();
  
  const [open, setOpen] = useState(false);

  const handleIssueBook = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    createBorrowing({
      userId: Number(formData.get("userId")),
      bookId: Number(formData.get("bookId")),
    }, {
      onSuccess: () => {
        toast({ title: "Book issued successfully" });
        setOpen(false);
      },
      onError: (err) => {
        toast({ title: "Error", description: err.message, variant: "destructive" });
      }
    });
  };

  const handleReturn = (id: number) => {
    returnBook(id, {
      onSuccess: () => toast({ title: "Book marked as returned" }),
      onError: (err) => toast({ title: "Error", description: err.message, variant: "destructive" })
    });
  };

  return (
    <DashboardLayout>
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
        <div>
          <h1 className="text-4xl font-display font-bold text-foreground mb-2">Borrowings</h1>
          <p className="text-muted-foreground">Manage book circulation and returns.</p>
        </div>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <button className="neon-button px-6 py-3 rounded-xl font-semibold bg-primary text-primary-foreground shadow-lg shadow-primary/25 flex items-center gap-2 hover:-translate-y-0.5">
              <Plus className="w-5 h-5" />
              Issue Book
            </button>
          </DialogTrigger>
          <DialogContent className="glass-panel border-white/20 sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="text-2xl font-display mb-4">Issue Book to User</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleIssueBook} className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-muted-foreground">Select Member</label>
                <select required name="userId" className="w-full px-4 py-3 rounded-xl bg-background border border-white/10 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary text-foreground">
                  <option value="">-- Select Member --</option>
                  {users?.map(u => (
                    <option key={u.id} value={u.id}>{u.username}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-muted-foreground">Select Book</label>
                <select required name="bookId" className="w-full px-4 py-3 rounded-xl bg-background border border-white/10 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary text-foreground">
                  <option value="">-- Select Book --</option>
                  {books?.filter(b => b.availableCopies > 0).map(b => (
                    <option key={b.id} value={b.id}>{b.title} ({b.availableCopies} available)</option>
                  ))}
                </select>
                <p className="text-xs text-muted-foreground mt-1">Only books with available copies are shown.</p>
              </div>
              <button disabled={isCreating} type="submit" className="w-full py-4 rounded-xl font-bold bg-primary text-primary-foreground hover:bg-primary/90 transition-all mt-4 disabled:opacity-50">
                {isCreating ? <Loader2 className="w-5 h-5 animate-spin mx-auto" /> : "Confirm Issue"}
              </button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-20"><Loader2 className="w-10 h-10 animate-spin text-primary" /></div>
      ) : (
        <div className="glass-panel rounded-2xl border-white/10 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-white/5 border-b border-white/10 text-muted-foreground font-medium">
                  <th className="p-4 pl-6">Book</th>
                  <th className="p-4">Member</th>
                  <th className="p-4">Issue Date</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right pr-6">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {borrowings?.map(borrowing => (
                  <tr key={borrowing.id} className="hover:bg-white-[0.02] transition-colors">
                    <td className="p-4 pl-6">
                      <div className="font-bold text-white">{borrowing.book.title}</div>
                      <div className="text-xs text-muted-foreground">{borrowing.book.isbn}</div>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-secondary flex items-center justify-center text-xs border border-white/10">{borrowing.user.username[0].toUpperCase()}</div>
                        <span className="text-white">{borrowing.user.username}</span>
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center gap-2 text-muted-foreground text-sm">
                        <Calendar className="w-4 h-4" />
                        {format(new Date(borrowing.borrowDate), 'MMM dd, yyyy')}
                      </div>
                    </td>
                    <td className="p-4">
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold border ${
                        borrowing.status === 'returned' 
                          ? 'bg-green-500/10 text-green-400 border-green-500/20' 
                          : 'bg-primary/10 text-primary border-primary/20 shadow-[0_0_10px_rgba(0,240,255,0.1)]'
                      }`}>
                        {borrowing.status.toUpperCase()}
                      </span>
                    </td>
                    <td className="p-4 pr-6 text-right">
                      {borrowing.status === 'borrowed' ? (
                        <button 
                          onClick={() => handleReturn(borrowing.id)}
                          disabled={isReturning}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-lg text-sm font-medium transition-colors border border-white/10 disabled:opacity-50"
                        >
                          <CornerUpLeft className="w-4 h-4" />
                          Return
                        </button>
                      ) : (
                        <span className="text-xs text-muted-foreground">
                          {format(new Date(borrowing.returnDate!), 'MMM dd')}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
                {!borrowings?.length && (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-muted-foreground">
                      No active or past borrowings found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
