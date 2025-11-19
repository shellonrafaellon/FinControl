
// FIX: Imported ReactNode and replaced JSX.Element with it to resolve "Cannot find namespace 'JSX'" errors.
import type { ReactNode } from 'react';

export type TransactionType = 'income' | 'expense';
export type AccountType = 'checking' | 'savings' | 'investment' | 'credit_card' | 'wallet' | 'other' | 'salary' | 'food_voucher';
export type TransactionStatus = 'paid' | 'pending';
export type Currency = 'BRL' | 'USD';
export type InvestmentType = 'stock' | 'reit' | 'bond' | 'crypto' | 'mutual_fund' | 'etf' | 'treasury' | 'stock_us';

export interface Category {
  id: string;
  name: string;
  type: TransactionType;
  icon: ReactNode;
  color: string;
}

export interface Account {
  id: string;
  name: string;
  type: AccountType;
  balance: number; // Para cartão de crédito, isso representa o gasto atual (fatura)
  institution: string;
  icon: ReactNode;
  last4?: string;
  color?: string;
  includeInSum?: boolean;
  
  // Campos específicos para Cartão de Crédito
  limit?: number;
  closingDay?: number;
  dueDay?: number;
  brand?: 'visa' | 'mastercard' | 'elo' | 'amex' | 'hipercard' | 'other';
  linkedAccountId?: string; // Conta bancária usada para pagar a fatura
}

export interface Transaction {
  id: string;
  description: string;
  amount: number;
  date: string;
  categoryId: string;
  accountId: string;
  type: TransactionType;
  status: TransactionStatus;
}

export interface Budget {
    id: string;
    categoryId: string;
    limit: number;
    spent: number;
    month?: string; // Format YYYY-MM
}

export interface GoalDeposit {
    id: string;
    date: string;
    amount: number;
    accountId?: string; // Conta de onde saiu o dinheiro
}

export interface Goal {
    id: string;
    name: string;
    targetAmount: number;
    currentAmount: number;
    deadline: string;
    icon: string; // Mudado para string (identificador do ícone)
    color: string;
    description?: string;
    status: 'in_progress' | 'completed' | 'paused';
    deposits: GoalDeposit[];
}

export interface InvestmentTransaction {
    id: string;
    date: string;
    type: 'buy' | 'sell'; // buy = aporte, sell = retirada
    quantity: number;
    price: number; // Preço unitário
    totalAmount: number; // Valor total da operação
    broker?: string; // Corretora utilizada na transação
}

export interface Investment {
    id: string;
    name: string;
    ticker: string; // Ex: PETR4, AAPL
    type: InvestmentType;
    quantity: number;
    averagePrice: number; // Preço médio de compra
    currentPrice: number; // Cotação atual
    currency: Currency;
    broker: string; // Corretora onde o ativo está custodiado
    color?: string;
    transactions?: InvestmentTransaction[]; // Histórico de movimentações
}

export interface DashboardConfig {
    expensesByCategory: boolean;
    incomeByCategory: boolean;
    budgetSummary: boolean;
    goals: boolean;
    creditCardInfo: boolean;
    summaryCards: boolean;
    monthlyBalanceChart: boolean; // Placeholder for future
    expenseFrequency: boolean; // Placeholder for future
    pendingTransactions: boolean; // Placeholder for future
}
