
import React from 'react';
import type { Category, Account, Transaction, Budget, Goal, Investment } from './types';

// Helper function to convert string icon names (from DB) to JSX
export const getIconJSX = (iconName: string) => {
    // Map legacy or specific names if needed, otherwise default to font-awesome class
    // Basic cleanup
    const name = iconName.replace('fa-', '');
    return <i className={`fas fa-${name}`}></i>;
};

export const ICONS = {
    logo: <i className="fa-solid fa-piggy-bank text-primary-500"></i>,
    dashboard: <i className="fa-solid fa-chart-pie"></i>,
    transactions: <i className="fa-solid fa-right-left"></i>,
    accounts: <i className="fa-solid fa-wallet"></i>,
    budgets: <i className="fa-solid fa-bullseye"></i>, 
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
    
    // Default Category Icons map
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

// MOCK DATA - Kept for initial state if needed, but usually replaced by DB fetch
export const CATEGORIES: Category[] = [
    { id: 'cat1', name: 'Alimentação', type: 'expense', icon: ICONS.food, color: '#f97316' },
    { id: 'cat2', name: 'Transporte', type: 'expense', icon: ICONS.transport, color: '#3b82f6' },
    { id: 'cat3', name: 'Compras', type: 'expense', icon: ICONS.shopping, color: '#8b5cf6' },
    { id: 'cat7', name: 'Salário', type: 'income', icon: ICONS.salary, color: '#22c55e' },
];

export const ACCOUNTS: Account[] = [
    { id: 'acc1', name: 'Carteira', type: 'wallet', balance: 0, institution: 'Carteira', icon: ICONS.accounts, color: '#3b82f6', includeInSum: true },
];

export const TRANSACTIONS: Transaction[] = [];
export const BUDGETS: Budget[] = [];
export const GOALS: Goal[] = [];
export const INVESTMENTS: Investment[] = [];
