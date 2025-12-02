
import React, { useState, useMemo, useEffect } from 'react';
import Card from './common/Card';
import { ACCOUNTS, TRANSACTIONS as INITIAL_TRANSACTIONS, ICONS, CATEGORIES } from '../constants';
import type { Account, Transaction, TransactionType } from '../types';

const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
};

const MONTHS_LIST = [
    "Jan", "Fev", "Mar", "Abr", "Mai", "Jun",
    "Jul", "Ago", "Set", "Out", "Nov", "Dez"
];

// Helper: Get the "Reference Month" of an invoice based on transaction date and closing day.
// Returns a Date object set to the 1st of the reference month.
const getInvoiceReferenceDate = (dateStr: string, closingDay: number) => {
    const date = new Date(dateStr);
    // Normalize to ignore time part for safe comparison
    const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());

    // If transaction day is on or after closing day, it belongs to the NEXT month's invoice
    if (d.getDate() >= closingDay) {
        return new Date(d.getFullYear(), d.getMonth() + 1, 1);
    }
    // Otherwise it belongs to the current month's invoice
    return new Date(d.getFullYear(), d.getMonth(), 1);
};

const getMonthName = (date: Date) => {
    return date.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
};

const CreditCards = () => {
    // Local state for transactions to allow adding new ones
    const [transactions, setTransactions] = useState<Transaction[]>(INITIAL_TRANSACTIONS);
    const [cards, setCards] = useState<Account[]>(ACCOUNTS.filter(a => a.type === 'credit_card'));
    const [selectedCardId, setSelectedCardId] = useState<string | null>(cards.length > 0 ? cards[0].id : null);
    const [tab, setTab] = useState<'open' | 'closed'>('open');
    
    // Modals State
    const [isCardModalOpen, setIsCardModalOpen] = useState(false);
    const [isTransactionModalOpen, setIsTransactionModalOpen] = useState(false);
    
    // Editing State
    const [editingCardId, setEditingCardId] = useState<string | null>(null);
    const [editingTransactionId, setEditingTransactionId] = useState<string | null>(null);

    // State to track which invoice month we are viewing
    const [viewDate, setViewDate] = useState<Date>(new Date());

    // Date Picker State
    const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);
    const [pickerYear, setPickerYear] = useState(new Date().getFullYear());

    // New Card Form State
    const [cardFormData, setCardFormData] = useState<Partial<Account>>({
        name: '',
        limit: 0,
        closingDay: 1,
        dueDay: 10,
        brand: 'mastercard',
        linkedAccountId: '',
    });

    // New Transaction Form State
    const [transactionFormData, setTransactionFormData] = useState({
        description: '',
        amount: '',
        date: new Date().toISOString().split('T')[0],
        categoryId: CATEGORIES[0]?.id || '',
    });

    const selectedCard = useMemo(() => cards.find(c => c.id === selectedCardId), [cards, selectedCardId]);

    // Sync viewDate when Tab or Card changes
    useEffect(() => {
        if (selectedCard) {
            const today = new Date();
            const currentActiveInvoiceDate = getInvoiceReferenceDate(today.toISOString(), selectedCard.closingDay || 1);
            
            if (tab === 'open') {
                // If Open tab, force view to the Current Active Invoice
                setViewDate(currentActiveInvoiceDate);
                setIsDatePickerOpen(false);
            } else {
                // If Closed tab, default to the immediately previous month if we were viewing the open one
                // Or keep current viewDate if it is already in the past
                if (viewDate.getTime() >= currentActiveInvoiceDate.getTime()) {
                    const prevMonth = new Date(currentActiveInvoiceDate);
                    prevMonth.setMonth(prevMonth.getMonth() - 1);
                    setViewDate(prevMonth);
                }
            }
        }
    }, [tab, selectedCardId, selectedCard]); 

    // Sync Picker Year when viewDate changes
    useEffect(() => {
        setPickerYear(viewDate.getFullYear());
    }, [viewDate]);

    // Calculate Invoice Data
    const invoiceData = useMemo(() => {
        if (!selectedCard) return { total: 0, available: 0, dueDate: '-', referenceMonth: '', transactions: [] };

        const closingDay = selectedCard.closingDay || 1;
        const dueDay = selectedCard.dueDay || 10;
        const limit = selectedCard.limit || 0;

        // 1. Filter Transactions belonging to the VIEW DATE (Target Invoice)
        // NOTE: Using local state `transactions` here instead of constant
        const cardTransactions = transactions.filter(t => t.accountId === selectedCard.id);
        
        const filteredTransactions = cardTransactions.filter(t => {
            const tInvoiceDate = getInvoiceReferenceDate(t.date, closingDay);
            // Compare year and month
            return tInvoiceDate.getFullYear() === viewDate.getFullYear() && 
                   tInvoiceDate.getMonth() === viewDate.getMonth();
        });

        // Sort by date desc
        filteredTransactions.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

        // 2. Calculate Total of the displayed invoice
        const invoiceTotal = filteredTransactions.reduce((sum, t) => {
            return sum + (t.type === 'expense' ? t.amount : -t.amount);
        }, 0);

        // 3. Calculate Available Limit (Global calculation based on ALL card transactions, not just this month)
        // In a real app, this would be backend logic. Simplified here:
        const totalSpent = cardTransactions.reduce((sum, t) => sum + (t.type === 'expense' ? t.amount : -t.amount), 0);
        const available = limit - totalSpent; 

        // 4. Determine Due Date string for the View Date
        const dueDateObj = new Date(viewDate.getFullYear(), viewDate.getMonth(), dueDay);
        const dueDateStr = dueDateObj.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
        
        // Reference Name
        const referenceMonthName = getMonthName(viewDate);

        return {
            total: invoiceTotal,
            available: available > 0 ? available : 0,
            dueDate: dueDateStr,
            referenceMonth: referenceMonthName,
            transactions: filteredTransactions
        };
    }, [selectedCard, viewDate, transactions]);

    // --- CARD ACTIONS ---

    const openAddCardModal = () => {
        setEditingCardId(null);
        setCardFormData({ name: '', limit: 0, closingDay: 1, dueDay: 10, brand: 'mastercard', linkedAccountId: '' });
        setIsCardModalOpen(true);
    };

    const openEditCardModal = (card: Account, e: React.MouseEvent) => {
        e.stopPropagation(); // Prevent selecting the card background
        setEditingCardId(card.id);
        setCardFormData({
            name: card.name,
            limit: card.limit,
            closingDay: card.closingDay,
            dueDay: card.dueDay,
            brand: card.brand,
            linkedAccountId: card.linkedAccountId || ''
        });
        setIsCardModalOpen(true);
    };

    const handleDeleteCard = (id: string, e: React.MouseEvent) => {
        e.stopPropagation();
        if (window.confirm('Tem certeza que deseja excluir este cartão? Todas as faturas serão perdidas.')) {
            setCards(prev => prev.filter(c => c.id !== id));
            if (selectedCardId === id) {
                setSelectedCardId(null);
            }
        }
    };

    const handleSaveCard = () => {
        if (editingCardId) {
            // Update existing card
            setCards(prev => prev.map(c => c.id === editingCardId ? {
                ...c,
                name: cardFormData.name || c.name,
                limit: cardFormData.limit,
                closingDay: cardFormData.closingDay,
                dueDay: cardFormData.dueDay,
                brand: cardFormData.brand,
                linkedAccountId: cardFormData.linkedAccountId
            } : c));
            setEditingCardId(null);
        } else {
            // Create new card
            const newCard: Account = {
                id: Date.now().toString(),
                name: cardFormData.name || 'Novo Cartão',
                type: 'credit_card',
                balance: 0,
                institution: 'Cartão',
                icon: ICONS.creditCard,
                color: '#000000',
                includeInSum: true,
                limit: cardFormData.limit,
                closingDay: cardFormData.closingDay,
                dueDay: cardFormData.dueDay,
                brand: cardFormData.brand,
                linkedAccountId: cardFormData.linkedAccountId
            };
            setCards([...cards, newCard]);
        }
        
        setIsCardModalOpen(false);
        setCardFormData({ name: '', limit: 0, closingDay: 1, dueDay: 10, brand: 'mastercard', linkedAccountId: '' });
    };

    // --- TRANSACTION ACTIONS ---

    const openAddTransactionModal = () => {
        setEditingTransactionId(null);
        setTransactionFormData({
            description: '',
            amount: '',
            date: new Date().toISOString().split('T')[0],
            categoryId: CATEGORIES[0]?.id || '',
        });
        setIsTransactionModalOpen(true);
    };

    const openEditTransactionModal = (trx: Transaction) => {
        setEditingTransactionId(trx.id);
        setTransactionFormData({
            description: trx.description,
            amount: trx.amount.toString(),
            date: trx.date,
            categoryId: trx.categoryId
        });
        setIsTransactionModalOpen(true);
    };

    const handleDeleteTransaction = (id: string) => {
        if(window.confirm('Deseja excluir este lançamento da fatura?')) {
            setTransactions(prev => prev.filter(t => t.id !== id));
        }
    };

    const handleSaveTransaction = (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedCard || !transactionFormData.description || !transactionFormData.amount) return;

        if (editingTransactionId) {
            // Update Transaction
            setTransactions(prev => prev.map(t => t.id === editingTransactionId ? {
                ...t,
                description: transactionFormData.description,
                amount: parseFloat(transactionFormData.amount),
                date: transactionFormData.date,
                categoryId: transactionFormData.categoryId
            } : t));
            setEditingTransactionId(null);
        } else {
            // New Transaction
            const newTransaction: Transaction = {
                id: Date.now().toString(),
                description: transactionFormData.description,
                amount: parseFloat(transactionFormData.amount),
                date: transactionFormData.date,
                categoryId: transactionFormData.categoryId,
                accountId: selectedCard.id,
                type: 'expense',
                status: 'pending',
            };
            setTransactions(prev => [newTransaction, ...prev]);
        }

        setIsTransactionModalOpen(false);
        setTransactionFormData({
            description: '',
            amount: '',
            date: new Date().toISOString().split('T')[0],
            categoryId: CATEGORIES[0]?.id || '',
        });
    };

    const handleMonthChange = (direction: 'prev' | 'next') => {
        const newDate = new Date(viewDate);
        newDate.setMonth(newDate.getMonth() + (direction === 'next' ? 1 : -1));
        setViewDate(newDate);
    };
    
    const handlePickerSelectMonth = (monthIndex: number) => {
        const newDate = new Date(pickerYear, monthIndex, 1);
        setViewDate(newDate);
        setIsDatePickerOpen(false);
    };

    // Current active invoice date (to prevent going to future in closed tab)
    const currentActiveInvoiceDate = useMemo(() => {
        if (!selectedCard) return new Date();
        const today = new Date();
        return getInvoiceReferenceDate(today.toISOString(), selectedCard.closingDay || 1);
    }, [selectedCard]);

    const isNextDisabled = useMemo(() => {
        const nextViewDate = new Date(viewDate);
        nextViewDate.setMonth(nextViewDate.getMonth() + 1);
        return nextViewDate.getTime() >= currentActiveInvoiceDate.getTime();
    }, [viewDate, currentActiveInvoiceDate]);

    return (
        <div className="space-y-6">
            {/* Header with Tabs and Actions */}
            <div className="flex flex-col md:flex-row justify-between items-center gap-4">
                <h2 className="text-2xl font-bold text-gray-800 dark:text-white self-start md:self-center">Cartões de crédito</h2>
                
                <div className="flex items-center bg-white dark:bg-gray-800 rounded-full p-1 shadow-sm border border-gray-200 dark:border-gray-700">
                    <button 
                        onClick={() => setTab('open')}
                        className={`px-4 py-1.5 rounded-full text-sm font-semibold transition-all ${tab === 'open' ? 'bg-teal-600 text-white shadow-md' : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'}`}
                    >
                        Faturas abertas
                    </button>
                    <button 
                        onClick={() => setTab('closed')}
                        className={`px-4 py-1.5 rounded-full text-sm font-semibold transition-all ${tab === 'closed' ? 'bg-teal-600 text-white shadow-md' : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'}`}
                    >
                        Faturas fechadas
                    </button>
                </div>

                <div className="flex gap-2 self-end md:self-center">
                    <button onClick={openAddCardModal} className="w-10 h-10 rounded-full bg-gray-100 dark:bg-gray-700 flex items-center justify-center text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors" title="Adicionar Cartão">
                        <i className="fas fa-plus"></i>
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left Column: Cards Grid */}
                <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4 content-start">
                    {/* New Card Button */}
                    <button 
                        onClick={openAddCardModal}
                        className="bg-white dark:bg-gray-800 rounded-2xl p-6 h-48 border-2 border-dashed border-gray-200 dark:border-gray-700 flex flex-col items-center justify-center text-teal-600 dark:text-teal-500 hover:bg-teal-50 dark:hover:bg-teal-900/20 hover:border-teal-300 transition-all group"
                    >
                        <div className="w-12 h-12 rounded-full border-2 border-teal-600 dark:border-teal-500 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                            <i className="fas fa-plus text-xl"></i>
                        </div>
                        <span className="font-medium text-lg">Novo cartão de crédito</span>
                    </button>

                    {/* Existing Cards */}
                    {cards.map(card => (
                        <div 
                            key={card.id}
                            onClick={() => setSelectedCardId(card.id)}
                            className={`bg-white dark:bg-gray-800 rounded-2xl p-6 h-48 shadow-sm flex flex-col justify-center items-center cursor-pointer transition-all border-2 relative overflow-hidden group ${selectedCardId === card.id ? 'border-teal-500 ring-2 ring-teal-100 dark:ring-teal-900' : 'border-transparent hover:border-gray-200 dark:hover:border-gray-700'}`}
                        >
                            {/* Card Action Buttons (Edit/Delete) */}
                            <div className="absolute top-3 right-3 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                                <button 
                                    onClick={(e) => openEditCardModal(card, e)}
                                    className="w-8 h-8 rounded-full bg-gray-100 dark:bg-gray-700 text-gray-500 hover:text-teal-600 hover:bg-teal-50 dark:hover:bg-teal-900/30 flex items-center justify-center transition-colors"
                                    title="Editar Cartão"
                                >
                                    <i className="fas fa-pen text-xs"></i>
                                </button>
                                <button 
                                    onClick={(e) => handleDeleteCard(card.id, e)}
                                    className="w-8 h-8 rounded-full bg-gray-100 dark:bg-gray-700 text-gray-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 flex items-center justify-center transition-colors"
                                    title="Excluir Cartão"
                                >
                                    <i className="fas fa-trash text-xs"></i>
                                </button>
                            </div>

                            <div className={`absolute top-0 left-0 w-full h-1 ${selectedCardId === card.id ? 'bg-teal-500' : 'bg-transparent'}`}></div>
                            
                            {card.brand === 'visa' && <i className="fab fa-cc-visa text-5xl text-blue-800 mb-4"></i>}
                            {card.brand === 'mastercard' && <i className="fab fa-cc-mastercard text-5xl text-orange-600 mb-4"></i>}
                            {!['visa', 'mastercard'].includes(card.brand || '') && <i className="fas fa-credit-card text-5xl text-gray-400 mb-4"></i>}
                            
                            <p className="font-bold text-xl text-gray-800 dark:text-white">{card.name}</p>
                            <p className="text-sm text-gray-500 mt-1">Limite: {formatCurrency(card.limit || 0)}</p>
                            {card.last4 && <p className="text-xs text-gray-400 mt-1 font-mono">•••• {card.last4}</p>}
                        </div>
                    ))}
                </div>

                {/* Right Column: Invoice Details */}
                <div className="lg:col-span-1 space-y-5">
                    {selectedCard ? (
                        <>
                            {/* Consolidated Invoice Summary Card */}
                            <div className={`rounded-2xl shadow-md overflow-hidden border ${tab === 'open' ? 'border-teal-100 dark:border-teal-900 bg-white dark:bg-gray-800' : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800'}`}>
                                {/* Header with Navigation */}
                                <div className={`p-4 ${tab === 'open' ? 'bg-teal-50 dark:bg-teal-900/30' : 'bg-gray-50 dark:bg-gray-700/50'} flex justify-between items-center`}>
                                    <div className="flex items-center text-sm font-semibold text-gray-500 dark:text-gray-400">
                                        <i className={`fas ${tab === 'open' ? 'fa-door-open' : 'fa-lock'} mr-2`}></i>
                                        {tab === 'open' ? 'FATURA ABERTA' : 'FATURA FECHADA'}
                                    </div>
                                    
                                    {/* Month Navigation */}
                                    {tab === 'closed' && (
                                        <div className="flex items-center gap-1">
                                            <button onClick={() => handleMonthChange('prev')} className="w-6 h-6 flex items-center justify-center rounded-full hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-600 dark:text-gray-300"><i className="fas fa-chevron-left text-xs"></i></button>
                                            
                                             {/* Date Picker Trigger */}
                                            <div className="relative">
                                                <button onClick={() => setIsDatePickerOpen(!isDatePickerOpen)} className="px-2 py-1 text-sm font-bold text-gray-700 dark:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-600 rounded flex items-center">
                                                    {invoiceData.referenceMonth.split(' ')[0].substring(0, 3)}
                                                </button>
                                                {isDatePickerOpen && (
                                                    <>
                                                        <div className="fixed inset-0 z-20 cursor-default" onClick={() => setIsDatePickerOpen(false)}></div>
                                                        <div className="absolute top-full right-0 mt-2 w-64 bg-white dark:bg-gray-800 rounded-xl shadow-xl border border-gray-100 dark:border-gray-600 z-30 p-3">
                                                            <div className="flex justify-between items-center mb-2">
                                                                <button onClick={() => setPickerYear(pickerYear - 1)}><i className="fas fa-chevron-left"></i></button>
                                                                <span className="font-bold">{pickerYear}</span>
                                                                <button onClick={() => setPickerYear(pickerYear + 1)}><i className="fas fa-chevron-right"></i></button>
                                                            </div>
                                                            <div className="grid grid-cols-4 gap-1">
                                                                {MONTHS_LIST.map((m, i) => {
                                                                    const targetDate = new Date(pickerYear, i, 1);
                                                                    const disabled = targetDate.getTime() >= currentActiveInvoiceDate.getTime();
                                                                    return (
                                                                        <button key={m} onClick={() => handlePickerSelectMonth(i)} disabled={disabled} className={`p-1 text-xs rounded ${viewDate.getMonth() === i && viewDate.getFullYear() === pickerYear ? 'bg-teal-100 text-teal-700' : ''} ${disabled ? 'opacity-30' : 'hover:bg-gray-100'}`}>{m}</button>
                                                                    )
                                                                })}
                                                            </div>
                                                        </div>
                                                    </>
                                                )}
                                            </div>

                                            <button onClick={() => handleMonthChange('next')} disabled={isNextDisabled} className={`w-6 h-6 flex items-center justify-center rounded-full ${isNextDisabled ? 'opacity-30' : 'hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-600 dark:text-gray-300'}`}><i className="fas fa-chevron-right text-xs"></i></button>
                                        </div>
                                    )}
                                    
                                    {tab === 'open' && (
                                         <span className="text-sm font-bold text-teal-600 dark:text-teal-400 uppercase">{invoiceData.referenceMonth}</span>
                                    )}
                                </div>

                                {/* Main Value */}
                                <div className="p-6 text-center relative group">
                                    <p className="text-gray-500 dark:text-gray-400 text-sm mb-1">Valor total da fatura</p>
                                    <h3 className={`text-3xl font-bold ${tab === 'open' ? 'text-gray-800 dark:text-white' : 'text-gray-800 dark:text-white'}`}>
                                        {formatCurrency(invoiceData.total)}
                                    </h3>

                                    {/* Add Transaction Action (Only visible in Open Tab) */}
                                    {tab === 'open' && (
                                        <div className="mt-4">
                                            <button 
                                                onClick={openAddTransactionModal}
                                                className="text-sm font-semibold text-teal-600 bg-teal-50 hover:bg-teal-100 dark:bg-teal-900/30 dark:text-teal-400 dark:hover:bg-teal-900/50 px-4 py-2 rounded-lg transition-colors flex items-center justify-center mx-auto"
                                            >
                                                <i className="fas fa-plus-circle mr-2"></i> Lançar despesa
                                            </button>
                                        </div>
                                    )}
                                </div>

                                {/* Footer Info Grid */}
                                <div className="grid grid-cols-2 divide-x divide-gray-100 dark:divide-gray-700 border-t border-gray-100 dark:border-gray-700">
                                    <div className="p-4 text-center">
                                        <p className="text-xs text-gray-500 uppercase font-bold mb-1">Vencimento</p>
                                        <p className="text-gray-800 dark:text-gray-200 font-medium">{invoiceData.dueDate}</p>
                                    </div>
                                    <div className="p-4 text-center">
                                        <p className="text-xs text-gray-500 uppercase font-bold mb-1">Disponível</p>
                                        <p className="text-teal-600 dark:text-teal-400 font-medium">{formatCurrency(invoiceData.available)}</p>
                                    </div>
                                </div>
                            </div>

                            {/* Transactions List Header */}
                            <div className="flex items-center justify-between px-1">
                                <h3 className="font-bold text-gray-700 dark:text-gray-200">Lançamentos</h3>
                                <span className="text-xs text-gray-500 bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded-full">
                                    {invoiceData.transactions.length} itens
                                </span>
                            </div>

                            {/* Transactions List Cards */}
                            <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1 custom-scrollbar">
                                {invoiceData.transactions.length > 0 ? (
                                    invoiceData.transactions.map(trx => {
                                        const category = CATEGORIES.find(c => c.id === trx.categoryId);
                                        const isExpense = trx.type === 'expense';
                                        
                                        return (
                                            <div key={trx.id} className="bg-white dark:bg-gray-800 rounded-xl p-3 shadow-sm border border-gray-100 dark:border-gray-700 flex items-center justify-between hover:shadow-md transition-shadow group">
                                                <div className="flex items-center">
                                                    <div className="w-10 h-10 rounded-full flex items-center justify-center text-white mr-3 shrink-0" style={{ backgroundColor: category?.color || '#ccc' }}>
                                                        {category?.icon}
                                                    </div>
                                                    <div>
                                                        <p className="font-semibold text-gray-800 dark:text-gray-200 text-sm line-clamp-1">{trx.description}</p>
                                                        <p className="text-xs text-gray-500 dark:text-gray-400">
                                                            {new Date(trx.date).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })} • {category?.name}
                                                        </p>
                                                    </div>
                                                </div>
                                                <div className="text-right">
                                                    <p className={`font-bold text-sm ${isExpense ? 'text-gray-800 dark:text-gray-100' : 'text-green-500'}`}>
                                                        {formatCurrency(trx.amount)}
                                                    </p>
                                                    
                                                    {/* Edit/Delete buttons for transaction */}
                                                    <div className="flex items-center justify-end mt-1 gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                                        <button 
                                                            onClick={() => openEditTransactionModal(trx)}
                                                            className="text-gray-400 hover:text-teal-600 transition-colors"
                                                            title="Editar"
                                                        >
                                                            <i className="fas fa-pen text-xs"></i>
                                                        </button>
                                                        <button 
                                                            onClick={() => handleDeleteTransaction(trx.id)}
                                                            className="text-gray-400 hover:text-red-500 transition-colors"
                                                            title="Excluir"
                                                        >
                                                            <i className="fas fa-trash text-xs"></i>
                                                        </button>
                                                    </div>
                                                    {/* Keep status visible if not hovering */}
                                                    <div className="flex items-center justify-end mt-1 gap-1 group-hover:hidden">
                                                        {trx.status === 'paid' ? (
                                                             <span className="text-[10px] flex items-center text-green-600 bg-green-100 dark:bg-green-900/30 px-1.5 py-0.5 rounded">
                                                                <i className="fas fa-check mr-1"></i> Pago
                                                             </span>
                                                        ) : (
                                                            <span className="text-[10px] flex items-center text-yellow-600 bg-yellow-100 dark:bg-yellow-900/30 px-1.5 py-0.5 rounded">
                                                                <i className="fas fa-clock mr-1"></i> Pendente
                                                             </span>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })
                                ) : (
                                    <div className="flex flex-col items-center justify-center py-10 text-gray-400 border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-xl">
                                        <i className="fas fa-receipt text-3xl mb-2 opacity-50"></i>
                                        <p className="text-sm">Nenhum lançamento</p>
                                    </div>
                                )}
                            </div>
                        </>
                    ) : (
                        <div className="p-8 text-center text-gray-500 bg-gray-50 dark:bg-gray-800/50 rounded-xl">
                            Selecione um cartão para ver os detalhes.
                        </div>
                    )}
                </div>
            </div>

            {/* ADD/EDIT CARD MODAL */}
            {isCardModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setIsCardModalOpen(false)}></div>
                    <div className="relative bg-white dark:bg-gray-800 rounded-3xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col max-h-[90vh]">
                        
                        <div className="p-4 flex justify-between items-center">
                            <h3 className="text-xl font-bold text-gray-800 dark:text-white">
                                {editingCardId ? 'Editar Cartão' : 'Novo cartão de crédito'}
                            </h3>
                            <button onClick={() => setIsCardModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                                <i className="fas fa-times text-lg"></i>
                            </button>
                        </div>

                        <div className="p-6 pt-0 overflow-y-auto custom-scrollbar space-y-6">
                            {/* LIMIT INPUT */}
                            <div>
                                <label className="block text-sm text-gray-500 mb-1">Limite</label>
                                <div className="relative">
                                    <span className="absolute left-0 top-1 text-lg font-bold text-teal-600">R$</span>
                                    <input 
                                        type="number" 
                                        value={cardFormData.limit}
                                        onChange={(e) => setCardFormData({...cardFormData, limit: parseFloat(e.target.value)})}
                                        className="w-full pl-8 py-1 text-3xl font-bold text-teal-600 bg-transparent border-b-2 border-orange-500 outline-none focus:border-teal-600 transition-colors placeholder-teal-600/50"
                                        placeholder="0,00"
                                    />
                                </div>
                                <p className="text-xs text-orange-500 mt-1">Deve ter um valor diferente de 0</p>
                            </div>

                            {/* DESCRIPTION */}
                            <div className="relative">
                                <i className="fas fa-file absolute left-0 top-3 text-gray-400"></i>
                                <input 
                                    type="text" 
                                    value={cardFormData.name}
                                    onChange={(e) => setCardFormData({...cardFormData, name: e.target.value})}
                                    placeholder="Descrição"
                                    className="w-full pl-8 py-2.5 border-b border-gray-300 dark:border-gray-600 bg-transparent outline-none focus:border-teal-500 transition-colors text-gray-800 dark:text-white"
                                />
                            </div>

                            {/* BRAND */}
                            <div className="relative">
                                <i className="fas fa-wallet absolute left-0 top-3 text-gray-400"></i>
                                <select 
                                    value={cardFormData.brand}
                                    onChange={(e) => setCardFormData({...cardFormData, brand: e.target.value as any})}
                                    className="w-full pl-8 py-2.5 border-b border-gray-300 dark:border-gray-600 bg-transparent outline-none focus:border-teal-500 transition-colors appearance-none text-gray-800 dark:text-white"
                                >
                                    <option value="mastercard">Mastercard</option>
                                    <option value="visa">Visa</option>
                                    <option value="elo">Elo</option>
                                    <option value="amex">American Express</option>
                                    <option value="other">Outros</option>
                                </select>
                                <i className="fas fa-chevron-down absolute right-0 top-3 text-gray-400 text-xs pointer-events-none"></i>
                            </div>

                            {/* LINKED ACCOUNT */}
                            <div className="relative">
                                <i className="fas fa-building-columns absolute left-0 top-3 text-gray-400"></i>
                                <select 
                                    value={cardFormData.linkedAccountId}
                                    onChange={(e) => setCardFormData({...cardFormData, linkedAccountId: e.target.value})}
                                    className="w-full pl-8 py-2.5 border-b border-gray-300 dark:border-gray-600 bg-transparent outline-none focus:border-teal-500 transition-colors appearance-none text-gray-800 dark:text-white"
                                >
                                    <option value="">Vincular à conta</option>
                                    {ACCOUNTS.filter(a => a.type !== 'credit_card').map(acc => (
                                        <option key={acc.id} value={acc.id}>{acc.name}</option>
                                    ))}
                                </select>
                                <i className="fas fa-chevron-down absolute right-0 top-3 text-gray-400 text-xs pointer-events-none"></i>
                            </div>

                            {/* DAYS */}
                            <div className="space-y-4">
                                <div>
                                    <label className="block text-sm text-gray-500 mb-1">Dia de fechamento</label>
                                    <div className="relative">
                                        <i className="fas fa-calendar absolute left-0 top-3 text-gray-400"></i>
                                        <select 
                                            value={cardFormData.closingDay}
                                            onChange={(e) => setCardFormData({...cardFormData, closingDay: parseInt(e.target.value)})}
                                            className="w-full pl-8 py-2.5 border-b border-gray-300 dark:border-gray-600 bg-transparent outline-none focus:border-teal-500 transition-colors appearance-none text-gray-800 dark:text-white"
                                        >
                                            {Array.from({length: 31}, (_, i) => i + 1).map(d => (
                                                <option key={d} value={d}>{d}</option>
                                            ))}
                                        </select>
                                        <i className="fas fa-chevron-down absolute right-0 top-3 text-gray-400 text-xs pointer-events-none"></i>
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm text-gray-500 mb-1">Dia do vencimento</label>
                                    <div className="relative">
                                        <i className="fas fa-calendar-check absolute left-0 top-3 text-gray-400"></i>
                                        <select 
                                            value={cardFormData.dueDay}
                                            onChange={(e) => setCardFormData({...cardFormData, dueDay: parseInt(e.target.value)})}
                                            className="w-full pl-8 py-2.5 border-b border-gray-300 dark:border-gray-600 bg-transparent outline-none focus:border-teal-500 transition-colors appearance-none text-gray-800 dark:text-white"
                                        >
                                            {Array.from({length: 31}, (_, i) => i + 1).map(d => (
                                                <option key={d} value={d}>{d}</option>
                                            ))}
                                        </select>
                                        <i className="fas fa-chevron-down absolute right-0 top-3 text-gray-400 text-xs pointer-events-none"></i>
                                    </div>
                                </div>
                            </div>

                            <div className="pt-4 flex gap-4">
                                {!editingCardId && (
                                    <button 
                                        className="flex-1 py-3 text-teal-600 font-bold hover:bg-teal-50 rounded-lg transition-colors"
                                        onClick={() => {
                                            handleSaveCard();
                                            setIsCardModalOpen(true);
                                            setEditingCardId(null);
                                            setCardFormData({ name: '', limit: 0, closingDay: 1, dueDay: 10, brand: 'mastercard', linkedAccountId: '' });
                                        }}
                                    >
                                        SALVAR E CRIAR NOVO
                                    </button>
                                )}
                                <button 
                                    onClick={handleSaveCard}
                                    className={`flex-1 py-3 bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-white font-bold rounded-lg transition-colors ${editingCardId ? 'w-full' : ''}`}
                                >
                                    {editingCardId ? 'SALVAR ALTERAÇÕES' : 'SALVAR'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* ADD/EDIT TRANSACTION MODAL */}
            {isTransactionModalOpen && selectedCard && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setIsTransactionModalOpen(false)}></div>
                    <div className="relative bg-white dark:bg-gray-800 rounded-3xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col max-h-[90vh]">
                        
                        <div className="bg-teal-600 p-5 flex justify-between items-center shrink-0">
                            <h3 className="text-white font-bold text-xl flex items-center">
                                <i className="fas fa-credit-card mr-2"></i>
                                {editingTransactionId ? 'Editar Despesa' : 'Nova Despesa'}
                            </h3>
                            <button 
                                onClick={() => setIsTransactionModalOpen(false)} 
                                className="text-white/80 hover:text-white transition-colors p-1 rounded-full hover:bg-white/10"
                            >
                                <i className="fas fa-times text-xl"></i>
                            </button>
                        </div>

                        <form onSubmit={handleSaveTransaction} className="p-6 space-y-5 overflow-y-auto custom-scrollbar">
                            
                            {/* Card Display (Locked) */}
                            <div className="bg-gray-50 dark:bg-gray-700/50 p-3 rounded-lg flex items-center border border-gray-200 dark:border-gray-700">
                                <i className="fas fa-lock text-gray-400 mr-3"></i>
                                <div className="flex-1">
                                    <p className="text-xs text-gray-500 uppercase font-bold">Cartão Vinculado</p>
                                    <p className="font-bold text-gray-800 dark:text-white">{selectedCard.name}</p>
                                </div>
                                {selectedCard.brand === 'visa' && <i className="fab fa-cc-visa text-2xl text-blue-800"></i>}
                                {selectedCard.brand === 'mastercard' && <i className="fab fa-cc-mastercard text-2xl text-orange-600"></i>}
                            </div>

                            {/* Amount */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Valor (R$)</label>
                                <div className="relative">
                                    <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400">
                                        <i className="fas fa-dollar-sign"></i>
                                    </span>
                                    <input
                                        type="number"
                                        name="amount"
                                        required
                                        min="0.01"
                                        step="0.01"
                                        autoFocus
                                        value={transactionFormData.amount}
                                        onChange={(e) => setTransactionFormData({...transactionFormData, amount: e.target.value})}
                                        className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-teal-500 focus:border-transparent outline-none transition-all text-lg font-bold"
                                        placeholder="0,00"
                                    />
                                </div>
                            </div>

                            {/* Description */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Descrição</label>
                                <div className="relative">
                                    <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400">
                                        <i className="fas fa-pen"></i>
                                    </span>
                                    <input
                                        type="text"
                                        name="description"
                                        required
                                        value={transactionFormData.description}
                                        onChange={(e) => setTransactionFormData({...transactionFormData, description: e.target.value})}
                                        className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-teal-500 focus:border-transparent outline-none transition-all"
                                        placeholder="Ex: Supermercado"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                {/* Date */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Data</label>
                                    <div className="relative">
                                        <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400">
                                            <i className="fas fa-calendar"></i>
                                        </span>
                                        <input
                                            type="date"
                                            name="date"
                                            required
                                            value={transactionFormData.date}
                                            onChange={(e) => setTransactionFormData({...transactionFormData, date: e.target.value})}
                                            className="w-full pl-10 pr-2 py-2.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-teal-500 focus:border-transparent outline-none transition-all"
                                        />
                                    </div>
                                </div>

                                {/* Category */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Categoria</label>
                                    <div className="relative">
                                        <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400">
                                            <i className="fas fa-tag"></i>
                                        </span>
                                        <select
                                            name="categoryId"
                                            value={transactionFormData.categoryId}
                                            onChange={(e) => setTransactionFormData({...transactionFormData, categoryId: e.target.value})}
                                            className="w-full pl-10 pr-6 py-2.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-teal-500 focus:border-transparent outline-none appearance-none transition-all"
                                        >
                                            {CATEGORIES.filter(c => c.type === 'expense').map(cat => (
                                                <option key={cat.id} value={cat.id}>{cat.name}</option>
                                            ))}
                                        </select>
                                    </div>
                                </div>
                            </div>

                            <div className="pt-4">
                                <button
                                    type="submit"
                                    className="w-full px-5 py-3 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-bold shadow-lg hover:shadow-teal-500/30 transition-all flex items-center justify-center"
                                >
                                    <i className="fas fa-check mr-2"></i> 
                                    {editingTransactionId ? 'Salvar Alterações' : 'Confirmar Lançamento'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default CreditCards;
