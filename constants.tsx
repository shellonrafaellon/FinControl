
import React from 'react';
import type { Category, Account, Transaction, Budget, Goal, Investment } from './types';

export const ICONS = {
    logo: <i className="fa-solid fa-piggy-bank text-primary-500"></i>,
    dashboard: <i className="fa-solid fa-chart-pie"></i>,
    transactions: <i className="fa-solid fa-right-left"></i>,
    accounts: <i className="fa-solid fa-wallet"></i>,
    budgets: <i className="fa-solid fa-bullseye"></i>, // Usado para Planejamento/Orçamentos
    goals: <i className="fa-solid fa-trophy"></i>,
    reports: <i className="fa-solid fa-chart-line"></i>,
    creditCard: <i className="fa-solid fa-credit-card"></i>,
    investments: <i className="fa-solid fa-arrow-trend-up"></i>,
    settings: <i className="fa-solid fa-gear"></i>,
    more: <i className="fa-solid fa-ellipsis"></i>,
    tags: <i className="fa-solid fa-tags"></i>,
    calendar: <i className="fa-solid fa-calendar-days"></i>,
    performance: <i className="fa-solid fa-gauge-high"></i>,
    import: <i className="fa-solid fa-file-import"></i>,
    export: <i className="fa-solid fa-file-export"></i>,
    categories: <i className="fa-solid fa-layer-group"></i>,
    chevronLeft: <i className="fa-solid fa-chevron-left"></i>,
    chevronRight: <i className="fa-solid fa-chevron-right"></i>,
    chevronDown: <i className="fa-solid fa-chevron-down"></i>,
    check: <i className="fa-solid fa-check"></i>,
    
    // Categorias de Despesas/Receitas
    food: <i className="fa-solid fa-utensils"></i>,
    transport: <i className="fa-solid fa-bus"></i>,
    shopping: <i className="fa-solid fa-shopping-cart"></i>,
    health: <i className="fa-solid fa-heart-pulse"></i>,
    home: <i className="fa-solid fa-home"></i>,
    salary: <i className="fa-solid fa-money-bill-wave"></i>,
    freelance: <i className="fa-solid fa-briefcase"></i>,
    investment: <i className="fa-solid fa-seedling"></i>,
    car: <i className="fa-solid fa-car"></i>,
    travel: <i className="fa-solid fa-plane"></i>,
    education: <i className="fa-solid fa-graduation-cap"></i>,
    bank: <i className="fa-solid fa-building-columns"></i>,
    other: <i className="fa-solid fa-circle-question"></i>,
};

export const CATEGORIES: Category[] = [
    { id: 'cat1', name: 'Alimentação', type: 'expense', icon: ICONS.food, color: '#f97316' },
    { id: 'cat2', name: 'Transporte', type: 'expense', icon: ICONS.transport, color: '#3b82f6' },
    { id: 'cat3', name: 'Compras', type: 'expense', icon: ICONS.shopping, color: '#8b5cf6' },
    { id: 'cat4', name: 'Saúde', type: 'expense', icon: ICONS.health, color: '#ef4444' },
    { id: 'cat5', name: 'Moradia', type: 'expense', icon: ICONS.home, color: '#10b981' },
    { id: 'cat6', name: 'Educação', type: 'expense', icon: ICONS.education, color: '#6366f1' },
    { id: 'cat7', name: 'Salário', type: 'income', icon: ICONS.salary, color: '#22c55e' },
    { id: 'cat8', name: 'Freelance', type: 'income', icon: ICONS.freelance, color: '#14b8a6' },
    { id: 'cat9', name: 'Investimentos', type: 'income', icon: ICONS.investment, color: '#f59e0b' },
];

export const ACCOUNTS: Account[] = [
    { id: 'acc1', name: 'Banco Principal', type: 'checking', balance: 5230.50, institution: 'Nubank', icon: ICONS.bank, color: '#820ad1', includeInSum: true },
    { id: 'acc2', name: 'Carteira Digital', type: 'wallet', balance: 850.25, institution: 'Carteira', icon: ICONS.accounts, color: '#3b82f6', includeInSum: true },
    { 
        id: 'acc3', 
        name: 'Cartão Platinum', 
        type: 'credit_card', 
        balance: -1250.80, 
        institution: 'Nubank', 
        last4: '1234', 
        icon: ICONS.creditCard, 
        color: '#820ad1', 
        includeInSum: false,
        limit: 5000,
        closingDay: 1,
        dueDay: 10,
        brand: 'mastercard'
    },
    { id: 'acc4', name: 'Poupança', type: 'savings', balance: 15000.00, institution: 'Caixa', icon: ICONS.bank, color: '#195bb6', includeInSum: true },
];

export const TRANSACTIONS: Transaction[] = [
    { id: 'trx1', description: 'Salário de Maio', amount: 5000, date: '2024-05-01', categoryId: 'cat7', accountId: 'acc1', type: 'income', status: 'paid' },
    { id: 'trx2', description: 'Aluguel', amount: 1200, date: '2024-05-05', categoryId: 'cat5', accountId: 'acc1', type: 'expense', status: 'paid' },
    { id: 'trx3', description: 'Supermercado', amount: 350.75, date: '2024-05-10', categoryId: 'cat1', accountId: 'acc3', type: 'expense', status: 'paid' },
    { id: 'trx4', description: 'Projeto de Design', amount: 750, date: '2024-05-12', categoryId: 'cat8', accountId: 'acc2', type: 'income', status: 'paid' },
    { id: 'trx5', description: 'Uber', amount: 25.50, date: '2024-05-15', categoryId: 'cat2', accountId: 'acc3', type: 'expense', status: 'paid' },
    { id: 'trx6', description: 'Cinema', amount: 45, date: '2024-05-18', categoryId: 'cat3', accountId: 'acc2', type: 'expense', status: 'pending' },
    { id: 'trx7', description: 'Farmácia', amount: 89.90, date: '2024-05-20', categoryId: 'cat4', accountId: 'acc1', type: 'expense', status: 'paid' },
    { id: 'trx8', description: 'Rendimento Poupança', amount: 50, date: '2024-05-25', categoryId: 'cat9', accountId: 'acc4', type: 'income', status: 'paid' },
];

export const BUDGETS: Budget[] = [
    { id: 'bud1', categoryId: 'cat1', limit: 800, spent: 350.75, month: '2024-05' },
    { id: 'bud2', categoryId: 'cat2', limit: 200, spent: 25.50, month: '2024-05' },
    { id: 'bud3', categoryId: 'cat3', limit: 500, spent: 45.00, month: '2024-05' },
];

export const GOALS: Goal[] = [
    { 
        id: 'goal1', 
        name: 'Viagem de Férias', 
        targetAmount: 5000, 
        currentAmount: 1800, 
        deadline: '2025-12-31', 
        icon: 'plane',
        color: '#ef4444',
        status: 'in_progress',
        deposits: [
            { id: 'd1', date: '2024-01-15', amount: 800, accountId: 'acc1' },
            { id: 'd2', date: '2024-02-20', amount: 1000, accountId: 'acc1' }
        ],
        description: 'Economia para viagem de fim de ano para o Nordeste.'
    },
    { 
        id: 'goal2', 
        name: 'Carro Novo', 
        targetAmount: 30000, 
        currentAmount: 12500, 
        deadline: '2026-06-30', 
        icon: 'car',
        color: '#8b5cf6',
        status: 'in_progress',
        deposits: [
             { id: 'd3', date: '2023-11-10', amount: 12500, accountId: 'acc4' }
        ],
        description: 'Entrada para trocar de carro.'
    },
];

export const INVESTMENTS: Investment[] = [
    // Renda Fixa
    { id: 'inv1', name: 'Tesouro Selic 2029', ticker: 'LFT2029', type: 'treasury', quantity: 2.5, averagePrice: 14200, currentPrice: 14350, currency: 'BRL', broker: 'NuInvest', color: '#16a34a' },
    
    // Ações Brasil
    { id: 'inv2', name: 'Petrobras PN', ticker: 'PETR4', type: 'stock', quantity: 100, averagePrice: 32.50, currentPrice: 36.80, currency: 'BRL', broker: 'XP Investimentos', color: '#eab308' },
    { id: 'inv3', name: 'Banco do Brasil', ticker: 'BBAS3', type: 'stock', quantity: 50, averagePrice: 48.00, currentPrice: 56.20, currency: 'BRL', broker: 'XP Investimentos', color: '#2563eb' },
    
    // FIIs
    { id: 'inv4', name: 'Maxi Renda', ticker: 'MXRF11', type: 'reit', quantity: 200, averagePrice: 10.20, currentPrice: 10.45, currency: 'BRL', broker: 'NuInvest', color: '#f97316' },

    // Stocks USA
    { id: 'inv5', name: 'Apple Inc.', ticker: 'AAPL', type: 'stock_us', quantity: 10, averagePrice: 175.00, currentPrice: 192.50, currency: 'USD', broker: 'Avenue', color: '#64748b' },
    { id: 'inv6', name: 'Microsoft', ticker: 'MSFT', type: 'stock_us', quantity: 5, averagePrice: 350.00, currentPrice: 415.00, currency: 'USD', broker: 'Avenue', color: '#0ea5e9' },
    
    // Crypto
    { id: 'inv7', name: 'Bitcoin', ticker: 'BTC', type: 'crypto', quantity: 0.05, averagePrice: 55000, currentPrice: 68500, currency: 'USD', broker: 'Binance', color: '#f59e0b' },
    { id: 'inv8', name: 'Ethereum', ticker: 'ETH', type: 'crypto', quantity: 0.5, averagePrice: 2800, currentPrice: 3500, currency: 'USD', broker: 'Binance', color: '#6366f1' },
];
