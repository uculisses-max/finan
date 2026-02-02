import React, { useState, useEffect } from 'react';
import { Transaction, ChatMessage } from './types';
import { sendMessageToGemini } from './services/geminiService';
import { TransactionList } from './components/TransactionList';
import { SpendingChart } from './components/SpendingChart';
import { ChatInterface } from './components/ChatInterface';
import { TransactionFormModal } from './components/TransactionFormModal';
import { Wallet, TrendingUp, AlertCircle, ChevronLeft, ChevronRight, Calendar, Plus, LayoutDashboard, PieChart, ArrowUpRight, ArrowDownRight, MessageCircle } from 'lucide-react';

const App: React.FC = () => {
  // Application State
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [currentInsight, setCurrentInsight] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  // Navigation State
  const [activeTab, setActiveTab] = useState<'dashboard' | 'reports'>('dashboard');
  const [isMobileChatOpen, setIsMobileChatOpen] = useState(false);
  
  // View State
  const [viewDate, setViewDate] = useState(new Date());
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  // Initial greeting
  useEffect(() => {
    setMessages([
      {
        id: '1',
        role: 'model',
        text: "Olá! Sou seu Copiloto. Como posso ajudar nas suas finanças hoje?"
      }
    ]);
  }, []);

  // Reset category filter when month changes
  useEffect(() => {
    setSelectedCategory('all');
  }, [viewDate]);

  const handleSendMessage = async (
    text: string, 
    attachment?: { data: string; mimeType: string; type: 'image' | 'audio' }
  ) => {
    const userMsgId = Date.now().toString();
    const newUserMsg: ChatMessage = {
      id: userMsgId,
      role: 'user',
      text: text,
      attachmentType: attachment?.type,
      attachmentUrl: attachment?.type === 'image' ? `data:${attachment.mimeType};base64,${attachment.data}` : undefined
    };

    setMessages(prev => [...prev, newUserMsg]);
    setIsLoading(true);

    try {
      const result = await sendMessageToGemini(text, messages, transactions, attachment);

      if (result.extractedTransaction) {
        const newTx: Transaction = {
          id: Date.now().toString(),
          ...result.extractedTransaction
        };
        setTransactions(prev => [newTx, ...prev]);
      }

      if (result.insight) {
        setCurrentInsight(result.insight);
      }

      const botMsgId = (Date.now() + 1).toString();
      setMessages(prev => [...prev, {
        id: botMsgId,
        role: 'model',
        text: result.conversationalResponse
      }]);

    } catch (error) {
      console.error(error);
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        role: 'model',
        text: "Tive um problema ao processar. Tente novamente."
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleManualTransaction = (transactionData: Omit<Transaction, 'id'>) => {
    const newTx: Transaction = {
        id: Date.now().toString(),
        ...transactionData
    };
    setTransactions(prev => [newTx, ...prev]);
  };

  const handlePrevMonth = () => {
    setViewDate(prev => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setViewDate(prev => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  const formattedMonth = viewDate.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  const capitalizedMonth = formattedMonth.charAt(0).toUpperCase() + formattedMonth.slice(1);

  const monthlyTransactions = transactions.filter(t => {
    const [year, month] = t.date.split('-').map(Number);
    return year === viewDate.getFullYear() && month === (viewDate.getMonth() + 1);
  });

  const totalBalance = monthlyTransactions.reduce((acc, t) => t.type === 'income' ? acc + t.amount : acc - t.amount, 0);
  const totalExpenses = monthlyTransactions.filter(t => t.type === 'expense').reduce((acc, t) => acc + t.amount, 0);
  const totalIncome = monthlyTransactions.filter(t => t.type === 'income').reduce((acc, t) => acc + t.amount, 0);

  const availableCategories = Array.from(new Set(monthlyTransactions.map(t => t.category))).sort();

  const listTransactions = selectedCategory === 'all' 
    ? monthlyTransactions 
    : monthlyTransactions.filter(t => t.category === selectedCategory);

  const categoryBreakdown = monthlyTransactions
    .filter(t => t.type === 'expense')
    .reduce((acc, curr) => {
      acc[curr.category] = (acc[curr.category] || 0) + curr.amount;
      return acc;
    }, {} as Record<string, number>);
    
  const sortedCategories = (Object.entries(categoryBreakdown) as [string, number][])
    .sort(([, a], [, b]) => b - a);

  return (
    <div className="h-screen w-full flex bg-[#F8FAFC] font-sans overflow-hidden text-slate-800">
      
      {/* 1. Left Navigation Rail (Desktop) */}
      <nav className="w-20 bg-white flex flex-col items-center py-6 border-r border-slate-100 shadow-sm z-20 hidden md:flex">
        <div className="mb-8">
          <div className="w-10 h-10 bg-gradient-to-br from-brand-500 to-brand-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-brand-200">
             <Wallet size={20} />
          </div>
        </div>
        
        <div className="space-y-4 w-full px-3">
          <button 
            onClick={() => setActiveTab('dashboard')}
            className={`w-full aspect-square rounded-xl flex items-center justify-center transition-all duration-200 ${activeTab === 'dashboard' ? 'bg-brand-50 text-brand-600 ring-1 ring-brand-100' : 'text-slate-400 hover:text-slate-600 hover:bg-slate-50'}`}
            title="Início"
          >
            <LayoutDashboard size={22} />
          </button>

          <button 
            onClick={() => setActiveTab('reports')}
            className={`w-full aspect-square rounded-xl flex items-center justify-center transition-all duration-200 ${activeTab === 'reports' ? 'bg-brand-50 text-brand-600 ring-1 ring-brand-100' : 'text-slate-400 hover:text-slate-600 hover:bg-slate-50'}`}
            title="Relatórios"
          >
            <PieChart size={22} />
          </button>
        </div>
      </nav>

      {/* 2. Main Content Area (Fluid) */}
      <main className="flex-1 flex flex-col h-full relative overflow-hidden">
        
        {/* Header */}
        <header className="px-6 md:px-8 py-6 bg-white border-b border-slate-100 flex justify-between items-center z-10">
          <div>
             <h1 className="text-xl md:text-2xl font-bold text-slate-900 tracking-tight">
               {activeTab === 'dashboard' ? 'Visão Geral' : 'Relatórios'}
             </h1>
             <div className="flex items-center gap-2 mt-1">
                <button onClick={handlePrevMonth} className="p-1 hover:bg-slate-100 rounded text-slate-400 hover:text-slate-600 transition"><ChevronLeft size={16}/></button>
                <span className="text-sm font-medium text-slate-500 w-24 text-center">{capitalizedMonth}</span>
                <button onClick={handleNextMonth} className="p-1 hover:bg-slate-100 rounded text-slate-400 hover:text-slate-600 transition"><ChevronRight size={16}/></button>
             </div>
          </div>
          
          <button 
            onClick={() => setIsModalOpen(true)}
            className="bg-brand-600 hover:bg-brand-700 text-white px-3 py-2 md:px-4 md:py-2.5 rounded-lg shadow-md shadow-brand-200 transition-all active:scale-95 flex items-center gap-2 text-sm font-semibold"
          >
            <Plus size={18} />
            <span className="hidden md:inline">Nova Transação</span>
          </button>
        </header>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 md:p-8 custom-scrollbar pb-24 md:pb-8">
          <div className="max-w-5xl mx-auto space-y-6 md:space-y-8">
            
            {activeTab === 'dashboard' ? (
              <>
                {/* Balance Cards Row */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {/* Total Balance - Hero Card */}
                  <div className="md:col-span-1 bg-gradient-to-br from-slate-800 to-slate-900 rounded-2xl p-6 text-white shadow-xl shadow-slate-200 relative overflow-hidden group">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-white opacity-5 rounded-full -mr-10 -mt-10 transition-transform group-hover:scale-110 duration-700"></div>
                    <p className="text-slate-300 text-sm font-medium mb-1">Saldo Total</p>
                    <h2 className="text-3xl font-bold tracking-tight mb-4">R$ {totalBalance.toFixed(2)}</h2>
                    <div className="flex items-center gap-2 text-xs text-slate-400 bg-white/10 w-fit px-2 py-1 rounded-full">
                       <Wallet size={12} /> Carteira Principal
                    </div>
                  </div>

                  {/* Income/Expense Summary */}
                  <div className="md:col-span-2 grid grid-cols-2 gap-4">
                     <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-center">
                        <div className="flex items-center gap-3 mb-2">
                           <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
                              <ArrowUpRight size={20} />
                           </div>
                           <span className="text-sm text-slate-500 font-medium">Entradas</span>
                        </div>
                        <p className="text-xl md:text-2xl font-bold text-slate-800">R$ {totalIncome.toFixed(2)}</p>
                     </div>
                     <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-center">
                        <div className="flex items-center gap-3 mb-2">
                           <div className="p-2 bg-rose-50 text-rose-600 rounded-lg">
                              <ArrowDownRight size={20} />
                           </div>
                           <span className="text-sm text-slate-500 font-medium">Saídas</span>
                        </div>
                        <p className="text-xl md:text-2xl font-bold text-slate-800">R$ {totalExpenses.toFixed(2)}</p>
                     </div>
                  </div>
                </div>

                {/* Insight Banner */}
                {currentInsight && (
                  <div className="bg-indigo-50 border border-indigo-100 rounded-2xl p-4 flex gap-4 animate-in fade-in slide-in-from-bottom-2">
                    <div className="p-2 bg-indigo-100 rounded-xl h-fit text-indigo-600">
                       <AlertCircle size={20} />
                    </div>
                    <div>
                       <h4 className="text-indigo-900 font-semibold text-sm mb-1">Insight do Copiloto</h4>
                       <p className="text-indigo-800 text-sm leading-relaxed">{currentInsight}</p>
                    </div>
                  </div>
                )}

                {/* Transactions Area */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                     <h3 className="text-lg font-bold text-slate-800">Histórico</h3>
                     
                     {/* Horizontal Categories Filter */}
                     {availableCategories.length > 0 && (
                        <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
                          <button
                             onClick={() => setSelectedCategory('all')}
                             className={`text-xs px-3 py-1.5 rounded-full font-medium transition whitespace-nowrap ${selectedCategory === 'all' ? 'bg-slate-800 text-white' : 'bg-white text-slate-500 border border-slate-200 hover:border-slate-300'}`}
                          >
                             Todos
                          </button>
                          {availableCategories.map(cat => (
                             <button
                                key={cat}
                                onClick={() => setSelectedCategory(cat)}
                                className={`text-xs px-3 py-1.5 rounded-full font-medium transition whitespace-nowrap ${selectedCategory === cat ? 'bg-brand-100 text-brand-700' : 'bg-white text-slate-500 border border-slate-200 hover:border-slate-300'}`}
                             >
                                {cat}
                             </button>
                          ))}
                        </div>
                     )}
                  </div>
                  
                  <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                     <TransactionList transactions={listTransactions} />
                  </div>
                </div>
              </>
            ) : (
              // REPORTS TAB
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
                   <h3 className="text-lg font-bold text-slate-800 mb-6 flex items-center gap-2">
                      <TrendingUp className="text-brand-500" size={20} /> 
                      Distribuição Visual
                   </h3>
                   <div className="h-72">
                     <SpendingChart transactions={monthlyTransactions} />
                   </div>
                </div>

                <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
                  <h3 className="text-lg font-bold text-slate-800 mb-6">Top Categorias</h3>
                  {sortedCategories.length === 0 ? (
                     <div className="flex flex-col items-center justify-center h-64 text-slate-400">
                        <PieChart size={40} className="mb-2 opacity-20" />
                        <p>Sem dados suficientes.</p>
                     </div>
                  ) : (
                    <div className="space-y-4">
                      {sortedCategories.map(([category, amount], index) => {
                        const percent = ((amount / totalExpenses) * 100).toFixed(1);
                        return (
                          <div key={category} className="group cursor-default">
                            <div className="flex items-end justify-between mb-1">
                               <span className="text-sm font-medium text-slate-700 group-hover:text-brand-600 transition">{category}</span>
                               <span className="text-sm font-semibold text-slate-900">R$ {amount.toFixed(2)}</span>
                            </div>
                            <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                               <div className="bg-brand-500 h-full rounded-full transition-all duration-500" style={{ width: `${percent}%` }}></div>
                            </div>
                            <p className="text-xs text-slate-400 text-right mt-1">{percent}% do total</p>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* 3. Chat Sidebar (Desktop Only) */}
      <aside className="w-[380px] bg-white border-l border-slate-200 hidden xl:flex flex-col shadow-xl z-20">
         <ChatInterface 
            messages={messages} 
            onSendMessage={handleSendMessage} 
            isLoading={isLoading} 
         />
      </aside>

      {/* 4. Mobile Chat Overlay */}
      {isMobileChatOpen && (
        <div className="fixed inset-0 z-50 bg-white xl:hidden animate-in slide-in-from-bottom-10 flex flex-col">
            <ChatInterface 
                messages={messages} 
                onSendMessage={handleSendMessage} 
                isLoading={isLoading}
                onClose={() => setIsMobileChatOpen(false)}
            />
        </div>
      )}

      {/* 5. Mobile Chat Floating Button */}
      <div className="xl:hidden fixed bottom-6 right-6 z-40">
         <button 
            onClick={() => setIsMobileChatOpen(true)}
            className="w-14 h-14 bg-indigo-600 text-white rounded-full shadow-xl shadow-indigo-200 flex items-center justify-center hover:bg-indigo-700 active:scale-95 transition-all"
         >
            <MessageCircle size={28} />
         </button>
      </div>

      <TransactionFormModal 
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleManualTransaction}
      />
    </div>
  );
};

export default App;