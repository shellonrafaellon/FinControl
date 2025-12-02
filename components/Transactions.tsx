
import React, { useState, useEffect } from 'react';
import Card from './common/Card';
import type { Transaction, TransactionType, TransactionStatus, Category, Account } from '../types';

const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
};

interface TransactionRowProps {
    transaction: Transaction;
    categories: Category[];
    accounts: Account[];
    onEdit: (t: Transaction) => void;
    onDelete: (id: string) => void;
}

const TransactionRow: React.FC<TransactionRowProps> = ({ transaction, categories, accounts, onEdit, onDelete }) => {
    const category = categories.find(c => c.id === transaction.categoryId);
    const account = accounts.find(a => a.id === transaction.accountId);
    const isExpense = transaction.type === 'expense';
    
    return (
        <tr className="border-b border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
            <td className="p-4">
                <div className="flex items-center">
                    <div className="w-10 h-10 flex items-center justify-center rounded-full mr-3 text-white shadow-sm" style={{ backgroundColor: category?.color || '#ccc' }}>
                        {category?.icon}
                    </div>
                    <div>
                        <p className="font-semibold text-gray-800 dark:text-gray-100">{transaction.description}</p>
                        <p className="text-sm text-gray-500 dark:text-gray-400">{category?.name || 'Categoria excluída'}</p>
                    </div>
                </div>
            </td>
            <td className={`p-4 font-bold ${isExpense ? 'text-red-500' : 'text-green-500'}`}>
                {isExpense ? '-' : '+'} {formatCurrency(transaction.amount)}
            </td>
            <td className="p-4 text-gray-600 dark:text-gray-300">
                {new Date(transaction.date).toLocaleDateString('pt-BR', { timeZone: 'UTC' })}
            </td>
            <td className="p-4 text-gray-600 dark:text-gray-300">
                <div className="flex items-center">
                    <span className="text-primary-500 mr-2">{account?.icon}</span>
                    <span>{account?.name || 'Conta desconhecida'}</span>
                </div>
            </td>
            <td className="p-4">
                <span className={`px-3 py-1 text-xs font-bold rounded-full border ${
                    transaction.status === 'paid' 
                    ? 'bg-green-100 text-green-700 border-green-200 dark:bg-green-900/30 dark:text-green-400 dark:border-green-800' 
                    : 'bg-yellow-100 text-yellow-700 border-yellow-200 dark:bg-yellow-900/30 dark:text-yellow-400 dark:border-yellow-800'
                }`}>
                    {transaction.status === 'paid' ? 'Pago' : 'Pendente'}
                </span>
            </td>
             <td className="p-4 text-right">
                <button 
                    onClick={() => onEdit(transaction)} 
                    className="text-gray-400 hover:text-blue-500 mr-3 transition-colors p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700"
                    title="Editar"
                >
                    <i className="fas fa-pen"></i>
                </button>
                <button 
                    onClick={() => onDelete(transaction.id)} 
                    className="text-gray-400 hover:text-red-500 transition-colors p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700"
                    title="Excluir"
                >
                    <i className="fas fa-trash"></i>
                </button>
            </td>
        </tr>
    );
};

interface TransactionsProps {
    categories: Category[];
    accounts: Account[];
    transactions: Transaction[];
    setTransactions: React.Dispatch<React.SetStateAction<Transaction[]>>;
    onAddTransaction: (t: Omit<Transaction, 'id'>) => Promise<void>;
    onUpdateTransaction: (t: Transaction) => Promise<void>;
    onDeleteTransaction: (id: string) => Promise<void>;
}

const Transactions: React.FC<TransactionsProps> = ({ categories, accounts, transactions, onAddTransaction, onUpdateTransaction, onDeleteTransaction }) => {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [editingTransactionId, setEditingTransactionId] = useState<string | null>(null);
    
    const [formData, setFormData] = useState({
        description: '',
        amount: '',
        date: new Date().toISOString().split('T')[0],
        categoryId: '',
        accountId: '',
        type: 'expense' as TransactionType,
        status: 'paid' as TransactionStatus
    });

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    // Helper to handle type change and automatically select the first valid category
    const handleTypeChange = (newType: TransactionType) => {
        const validCategories = categories.filter(c => c.type === newType);
        setFormData(prev => ({
            ...prev,
            type: newType,
            categoryId: validCategories.length > 0 ? validCategories[0].id : ''
        }));
    };

    const openModal = (transaction?: Transaction) => {
        if (transaction) {
            setEditingTransactionId(transaction.id);
            setFormData({
                description: transaction.description,
                amount: transaction.amount.toString(),
                date: transaction.date,
                categoryId: transaction.categoryId,
                accountId: transaction.accountId,
                type: transaction.type,
                status: transaction.status
            });
        } else {
            // Default state for new transaction
            const defaultType = 'expense';
            const validCategories = categories.filter(c => c.type === defaultType);
            
            setEditingTransactionId(null);
            setFormData({
                description: '',
                amount: '',
                date: new Date().toISOString().split('T')[0],
                categoryId: validCategories.length > 0 ? validCategories[0].id : '',
                accountId: accounts.length > 0 ? accounts[0].id : '',
                type: defaultType,
                status: 'paid'
            });
        }
        setIsModalOpen(true);
    };

    const handleDeleteClick = async (id: string) => {
        if (window.confirm('Tem certeza que deseja excluir esta transação?')) {
            await onDeleteTransaction(id);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        
        // Validations
        if (!formData.description || !formData.amount) {
            alert("Por favor, preencha a descrição e o valor.");
            return;
        }
        if (!formData.categoryId) {
            alert("Por favor, selecione uma categoria. Se não houver categorias, crie uma na aba 'Categorias'.");
            return;
        }
        if (!formData.accountId) {
            alert("Por favor, selecione uma conta.");
            return;
        }

        setIsLoading(true);
        try {
            const payload = {
                description: formData.description,
                amount: parseFloat(formData.amount),
                date: formData.date,
                categoryId: formData.categoryId,
                accountId: formData.accountId,
                type: formData.type,
                status: formData.status
            };

            if (editingTransactionId) {
                await onUpdateTransaction({
                    ...payload,
                    id: editingTransactionId
                });
            } else {
                await onAddTransaction(payload);
            }
            
            setIsModalOpen(false);
            setEditingTransactionId(null);
            // Reset form logic is handled in openModal or here if needed, but usually modal close is enough
        } catch (error) {
            console.error(error);
            // Error is typically handled in App.tsx callbacks, but we catch here to stop spinner
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <h2 className="text-2xl font-bold text-gray-800 dark:text-white">Últimas Transações</h2>
                <button 
                    onClick={() => openModal()}
                    className="bg-primary-600 hover:bg-primary-700 text-white px-5 py-2.5 rounded-lg font-semibold transition-all shadow-lg hover:shadow-primary-500/30 flex items-center"
                >
                    <i className="fas fa-plus mr-2"></i> Adicionar Transação
                </button>
            </div>

            <Card className="overflow-hidden border border-gray-100 dark:border-gray-700 shadow-sm">
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className="bg-gray-50 dark:bg-gray-700/50 border-b border-gray-200 dark:border-gray-700">
                            <tr>
                                <th className="p-4 font-semibold text-gray-600 dark:text-gray-300 text-sm uppercase tracking-wider">Descrição</th>
                                <th className="p-4 font-semibold text-gray-600 dark:text-gray-300 text-sm uppercase tracking-wider">Valor</th>
                                <th className="p-4 font-semibold text-gray-600 dark:text-gray-300 text-sm uppercase tracking-wider">Data</th>
                                <th className="p-4 font-semibold text-gray-600 dark:text-gray-300 text-sm uppercase tracking-wider">Conta</th>
                                <th className="p-4 font-semibold text-gray-600 dark:text-gray-300 text-sm uppercase tracking-wider">Status</th>
                                <th className="p-4 font-semibold text-gray-600 dark:text-gray-300 text-sm uppercase tracking-wider text-right">Ações</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                            {transactions.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).map(trx => (
                                <TransactionRow 
                                    key={trx.id} 
                                    transaction={trx} 
                                    categories={categories} 
                                    accounts={accounts} 
                                    onEdit={openModal}
                                    onDelete={handleDeleteClick}
                                />
                            ))}
                        </tbody>
                    </table>
                    {transactions.length === 0 && (
                        <div className="p-8 text-center text-gray-500 dark:text-gray-400">
                            Nenhuma transação encontrada.
                        </div>
                    )}
                </div>
            </Card>

            {/* Add/Edit Transaction Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
                    <div 
                        className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity" 
                        onClick={() => setIsModalOpen(false)}
                    ></div>
                    <div className="relative bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
                        <div className="bg-primary-600 p-5 flex justify-between items-center shrink-0">
                            <h3 className="text-white font-bold text-xl flex items-center">
                                <i className="fas fa-pen-to-square mr-2"></i>
                                {editingTransactionId ? 'Editar Transação' : 'Nova Transação'}
                            </h3>
                            <button 
                                onClick={() => setIsModalOpen(false)} 
                                className="text-white/80 hover:text-white transition-colors p-1 rounded-full hover:bg-white/10"
                            >
                                <i className="fas fa-times text-xl"></i>
                            </button>
                        </div>
                        
                        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto custom-scrollbar">
                            <div className="space-y-5">
                                {/* Type Selector */}
                                <div className="flex p-1 bg-gray-100 dark:bg-gray-700 rounded-lg">
                                    <button
                                        type="button"
                                        className={`flex-1 py-2 px-4 rounded-md text-sm font-semibold transition-all ${formData.type === 'expense' ? 'bg-white dark:bg-gray-600 text-red-500 shadow-sm' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'}`}
                                        onClick={() => handleTypeChange('expense')}
                                    >
                                        <i className="fas fa-minus-circle mr-2"></i> Despesa
                                    </button>
                                    <button
                                        type="button"
                                        className={`flex-1 py-2 px-4 rounded-md text-sm font-semibold transition-all ${formData.type === 'income' ? 'bg-white dark:bg-gray-600 text-green-500 shadow-sm' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'}`}
                                        onClick={() => handleTypeChange('income')}
                                    >
                                        <i className="fas fa-plus-circle mr-2"></i> Receita
                                    </button>
                                </div>

                                {/* Description */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Descrição</label>
                                    <div className="relative">
                                        <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400">
                                            <i className="fas fa-font"></i>
                                        </span>
                                        <input
                                            type="text"
                                            name="description"
                                            required
                                            value={formData.description}
                                            onChange={handleInputChange}
                                            className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition-all"
                                            placeholder="Ex: Compras do mês"
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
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
                                                value={formData.amount}
                                                onChange={handleInputChange}
                                                className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition-all"
                                                placeholder="0,00"
                                            />
                                        </div>
                                    </div>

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
                                                value={formData.date}
                                                onChange={handleInputChange}
                                                className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition-all"
                                            />
                                        </div>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                                    {/* Category */}
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Categoria</label>
                                        <div className="relative">
                                            <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400">
                                                <i className="fas fa-tag"></i>
                                            </span>
                                            <select
                                                name="categoryId"
                                                value={formData.categoryId}
                                                onChange={handleInputChange}
                                                required
                                                className="w-full pl-10 pr-8 py-2.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none appearance-none transition-all"
                                            >
                                                {categories.filter(c => c.type === formData.type).map(cat => (
                                                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                                                ))}
                                                {categories.filter(c => c.type === formData.type).length === 0 && (
                                                    <option value="">Sem categorias</option>
                                                )}
                                            </select>
                                            <span className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-gray-400">
                                                <i className="fas fa-chevron-down text-xs"></i>
                                            </span>
                                        </div>
                                    </div>

                                    {/* Account */}
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Conta / Cartão</label>
                                        <div className="relative">
                                            <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400">
                                                <i className="fas fa-wallet"></i>
                                            </span>
                                            <select
                                                name="accountId"
                                                value={formData.accountId}
                                                onChange={handleInputChange}
                                                required
                                                className="w-full pl-10 pr-8 py-2.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none appearance-none transition-all"
                                            >
                                                {accounts.map(acc => (
                                                    <option key={acc.id} value={acc.id}>{acc.name}</option>
                                                ))}
                                                 {accounts.length === 0 && (
                                                    <option value="">Sem contas</option>
                                                )}
                                            </select>
                                            <span className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-gray-400">
                                                <i className="fas fa-chevron-down text-xs"></i>
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                {/* Status */}
                                <div>
                                    <span className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Status</span>
                                    <div className="flex gap-4">
                                        <label className="flex items-center cursor-pointer group">
                                            <div className="relative flex items-center">
                                                <input 
                                                    type="radio" 
                                                    name="status" 
                                                    value="paid" 
                                                    checked={formData.status === 'paid'} 
                                                    onChange={handleInputChange}
                                                    className="peer sr-only"
                                                />
                                                <div className="w-5 h-5 border-2 border-gray-300 dark:border-gray-500 rounded-full peer-checked:border-green-500 peer-checked:bg-green-500 transition-all"></div>
                                                <div className="absolute inset-0 flex items-center justify-center text-white opacity-0 peer-checked:opacity-100 transition-opacity">
                                                    <i className="fas fa-check text-xs"></i>
                                                </div>
                                            </div>
                                            <span className="ml-2 text-gray-700 dark:text-gray-300 group-hover:text-gray-900 dark:group-hover:text-white">
                                                {formData.type === 'expense' ? 'Pago' : 'Recebido'}
                                            </span>
                                        </label>
                                        
                                        <label className="flex items-center cursor-pointer group">
                                             <div className="relative flex items-center">
                                                <input 
                                                    type="radio" 
                                                    name="status" 
                                                    value="pending" 
                                                    checked={formData.status === 'pending'} 
                                                    onChange={handleInputChange}
                                                    className="peer sr-only"
                                                />
                                                <div className="w-5 h-5 border-2 border-gray-300 dark:border-gray-500 rounded-full peer-checked:border-yellow-500 peer-checked:bg-yellow-500 transition-all"></div>
                                                <div className="absolute inset-0 flex items-center justify-center text-white opacity-0 peer-checked:opacity-100 transition-opacity">
                                                    <i className="fas fa-clock text-xs"></i>
                                                </div>
                                            </div>
                                            <span className="ml-2 text-gray-700 dark:text-gray-300 group-hover:text-gray-900 dark:group-hover:text-white">Pendente</span>
                                        </label>
                                    </div>
                                </div>
                            </div>

                            <div className="mt-8 pt-5 border-t border-gray-100 dark:border-gray-700 flex justify-end gap-3">
                                <button
                                    type="button"
                                    onClick={() => setIsModalOpen(false)}
                                    className="px-5 py-2.5 rounded-lg text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 font-medium transition-colors"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    disabled={isLoading}
                                    className="px-5 py-2.5 rounded-lg bg-primary-600 hover:bg-primary-700 text-white font-medium shadow-lg hover:shadow-primary-500/30 transition-all flex items-center disabled:opacity-50"
                                >
                                    {isLoading ? 'Salvando...' : <><i className="fas fa-save mr-2"></i> Salvar Transação</>}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Transactions;
