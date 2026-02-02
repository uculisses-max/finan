export interface Transaction {
  id: string;
  amount: number;
  category: string;
  date: string; // ISO date string YYYY-MM-DD
  description: string;
  type: 'expense' | 'income';
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  attachmentType?: 'image' | 'audio';
  attachmentUrl?: string; // Data URL for display
}

export interface FinancialSummary {
  totalBalance: number;
  monthlySpending: number;
  topCategories: { category: string; amount: number }[];
}

// Structured output from Gemini
export interface CopilotResponse {
  conversationalResponse: string;
  extractedTransaction: {
    amount: number;
    category: string;
    date: string;
    description: string;
    type: 'expense' | 'income';
  } | null;
  insight: string | null;
}
