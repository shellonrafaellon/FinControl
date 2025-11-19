
import React, { useState, useMemo } from 'react';
import Card from './common/Card';
import { BUDGETS as INITIAL_BUDGETS, CATEGORIES, TRANSACTIONS } from '../constants';
import type { Budget, Category } from '../types';

const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
};

const MONTHS_LIST = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];

const getMonthStr = (date: Date) => {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
};

// --- ICONS HELPER ---
const ICONS_UI = {
    arrowUp: <i className="fas fa-arrow-up"></i>,
    arrowDown: <i className="fas fa-arrow-down"></i>,
    scale: <i className="fas fa-scale-balanced"></i>,
    wallet: <i className="fas fa-wallet"></i>,
    check: <i className="fas fa-check"></i>,
    trash: <i className="fas fa-trash-alt"></i>,
    edit: <i className="fas fa-pen"></i>,
    plus: <i className="fas fa-plus"></i>,
    search: <i className="fas fa-search"></i>,
    copy: <i className="fas fa-copy"></i>,
};

// --- WIZARD COMPONENTS ---

interface WizardProps {
    onComplete: (newBudgets: Budget[]) => void;
    onCancel: () => void;
}

const Wizard: React.FC<WizardProps> = ({ onComplete, onCancel }) => {
    const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
    const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
    const [cardLogic, setCardLogic] = useState<'purchase' | 'invoice'>('invoice');
    const [budgetValues, setBudgetValues] = useState<{[key: string]: number}>({});
    const [searchTerm, setSearchTerm] = useState('');
    
    // New State for Step 1
    const [monthlyIncome, setMonthlyIncome] = useState<string>('');
    const [savingsPercentage, setSavingsPercentage] = useState<number>(20);

    // Filter categories for Step 2
    const filteredCategories = CATEGORIES.filter(c => 
        c.type === 'expense' && 
        c.name.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const toggleCategory = (id: string) => {
        setSelectedCategories(prev => 
            prev.includes(id) ? prev.filter(c => c !== id) : [...prev, id]
        );
    };

    const removeCategory = (id: string) => {
        setSelectedCategories(prev => prev.filter(c => c !== id));
        const newValues = { ...budgetValues };
        delete newValues[id];
        setBudgetValues(newValues);
    };

    const handleValueChange = (id: string, value: string) => {
        setBudgetValues(prev => ({
            ...prev,
            [id]: parseFloat(value) || 0
        }));
    };

    const finishWizard = () => {
        const newBudgets: Budget[] = selectedCategories.map(catId => ({
            id: Date.now().toString() + catId,
            categoryId: catId,
            limit: budgetValues[catId] || 0,
            spent: 0 
        }));
        onComplete(newBudgets);
    };

    // Calculations for Step 1 & 4
    const incomeVal = parseFloat(monthlyIncome) || 0;
    const savingsVal = incomeVal * (savingsPercentage / 100);
    const spendingBudget = incomeVal - savingsVal;
    
    // FIX: Ensure reduce returns number using Object.keys to avoid potential inference issues with Object.values
    const currentAllocated = Object.keys(budgetValues).reduce((a, key) => a + (budgetValues[key] || 0), 0);
    const remainingToAllocate = spendingBudget - currentAllocated;

    return (
        <div className="fixed inset-0 z-50 bg-gray-100 dark:bg-gray-900 flex items-center justify-center p-4 overflow-y-auto">
            
            {/* STEP 1: RENDA E ECONOMIA */}
            {step === 1 && (
                <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl w-full max-w-3xl p-8 animate-fadeIn flex flex-col h-full md:h-auto md:max-h-[90vh]">
                    <div className="flex justify-between items-center mb-2">
                        <button onClick={onCancel} className="text-gray-400 hover:text-gray-600 flex items-center gap-2">
                            <i className="fas fa-arrow-left"></i> Voltar
                        </button>
                        <h2 className="text-xl font-bold text-gray-800 dark:text-white">Criação do planejamento mensal</h2>
                    </div>
                    <p className="text-sm text-gray-500 font-bold mb-6">Renda mensal</p>

                    <div className="space-y-8 flex-1 overflow-y-auto custom-scrollbar">
                        {/* Income Input */}
                        <div>
                            <label className="block text-lg font-bold text-gray-800 dark:text-white mb-2">
                                Quanto você ganha por mês?
                            </label>
                            <div className="relative">
                                <span className="absolute left-0 bottom-2 text-purple-600 font-bold text-2xl">R$</span>
                                <input 
                                    type="number"
                                    value={monthlyIncome}
                                    onChange={(e) => setMonthlyIncome(e.target.value)}
                                    placeholder="0,00"
                                    className="w-full pl-10 py-2 text-3xl font-bold text-purple-600 border-b border-gray-300 dark:border-gray-600 bg-transparent outline-none focus:border-purple-600 transition-colors placeholder-purple-300"
                                    autoFocus
                                />
                            </div>
                        </div>

                        {/* Savings Input */}
                        <div>
                            <label className="block text-lg font-bold text-gray-800 dark:text-white mb-1">
                                E quanto você quer economizar por mês?
                            </label>
                            <p className="text-sm text-gray-500 mb-3">
                                Essa porcentagem será utilizada para calcular seu orçamento mensal de gastos.
                            </p>
                            <div className="relative w-32">
                                <input 
                                    type="number"
                                    value={savingsPercentage}
                                    onChange={(e) => setSavingsPercentage(Math.min(100, Math.max(0, parseInt(e.target.value) || 0)))}
                                    className="w-full py-2 text-3xl font-bold text-purple-600 border-b border-gray-300 dark:border-gray-600 bg-transparent outline-none focus:border-purple-600 transition-colors text-center"
                                />
                                <span className="absolute right-2 bottom-2 text-purple-600 font-bold text-2xl">%</span>
                            </div>
                        </div>

                        {/* Summary Card */}
                        <div className="bg-purple-100 dark:bg-purple-900/30 rounded-xl p-6 flex items-center gap-4">
                            <div className="w-12 h-12 rounded-full border-2 border-gray-800 dark:border-gray-200 flex items-center justify-center text-xl shrink-0">
                                <i className="fas fa-dollar-sign text-gray-800 dark:text-white"></i>
                            </div>
                            <div>
                                <p className="text-gray-700 dark:text-gray-200 font-medium">Seu orçamento mensal de gastos será:</p>
                                <p className="text-2xl font-bold text-gray-900 dark:text-white">{formatCurrency(spendingBudget)}</p>
                                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                                    E você economizará mensalmente: <span className="text-green-600 font-bold">{formatCurrency(savingsVal)}</span>
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="flex justify-end mt-6 pt-4 border-t border-gray-100 dark:border-gray-700">
                         <button 
                            onClick={() => setStep(2)}
                            disabled={incomeVal <= 0}
                            className={`w-14 h-14 rounded-full flex items-center justify-center transition-all ${incomeVal > 0 ? 'bg-gray-200 hover:bg-purple-600 text-gray-600 hover:text-white' : 'bg-gray-100 text-gray-300 cursor-not-allowed'}`}
                        >
                            <i className="fas fa-arrow-right"></i>
                        </button>
                    </div>
                </div>
            )}

            {/* STEP 2: SELEÇÃO DE CATEGORIAS */}
            {step === 2 && (
                <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl w-full max-w-2xl p-8 animate-fadeIn flex flex-col h-full md:h-auto md:max-h-[90vh]">
                    <div className="flex justify-between items-start mb-6 shrink-0">
                        <div>
                             <button onClick={() => setStep(1)} className="text-gray-400 hover:text-purple-600 mb-2 text-sm"><i className="fas fa-arrow-left mr-1"></i> Voltar</button>
                             <h2 className="text-2xl font-bold text-gray-800 dark:text-white">
                                Categorias do planejamento
                            </h2>
                        </div>
                        <button onClick={onCancel} className="text-gray-400 hover:text-gray-600"><i className="fas fa-times"></i></button>
                    </div>

                    <div className="relative mb-6 shrink-0">
                        <i className="fas fa-search absolute left-4 top-3.5 text-gray-400"></i>
                        <input 
                            type="text" 
                            placeholder="Buscar categoria" 
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-10 pr-4 py-3 border-b border-gray-300 dark:border-gray-700 bg-transparent outline-none text-gray-800 dark:text-white placeholder-gray-400 focus:border-purple-500 transition-colors"
                        />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 overflow-y-auto custom-scrollbar mb-8 flex-1 pr-2">
                        {filteredCategories.map(cat => (
                            <div key={cat.id} className="flex items-center justify-between p-3 hover:bg-gray-50 dark:hover:bg-gray-700/50 rounded-lg transition-colors cursor-pointer" onClick={() => toggleCategory(cat.id)}>
                                <div className="flex items-center">
                                    <div className="w-10 h-10 rounded-full flex items-center justify-center text-white mr-3 shadow-sm" style={{ backgroundColor: cat.color }}>
                                        {cat.icon}
                                    </div>
                                    <span className="font-medium text-gray-700 dark:text-gray-200">{cat.name}</span>
                                </div>
                                <div className={`w-6 h-6 rounded border flex items-center justify-center transition-all ${selectedCategories.includes(cat.id) ? 'bg-purple-600 border-purple-600 text-white' : 'border-gray-300 dark:border-gray-600'}`}>
                                    {selectedCategories.includes(cat.id) && <i className="fas fa-check text-xs"></i>}
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="flex justify-end shrink-0">
                        <button 
                            onClick={() => setStep(3)}
                            disabled={selectedCategories.length === 0}
                            className={`px-8 py-3 rounded-full font-bold text-white transition-all ${selectedCategories.length === 0 ? 'bg-gray-300 cursor-not-allowed' : 'bg-purple-600 hover:bg-purple-700 shadow-lg hover:shadow-purple-500/30'}`}
                        >
                            CONTINUAR
                        </button>
                    </div>
                </div>
            )}

            {/* STEP 3: LÓGICA DE CARTÃO */}
            {step === 3 && (
                <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl w-full max-w-3xl p-8 animate-fadeIn">
                    <div className="mb-8">
                        <button onClick={() => setStep(2)} className="text-gray-400 hover:text-purple-600 mb-4"><i className="fas fa-arrow-left mr-2"></i> Voltar</button>
                        <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-2">
                            Visualização de cartão de crédito
                        </h2>
                        <p className="text-gray-500">Escolha como quer registrar compras no cartão dentro do planejamento.</p>
                    </div>

                    <div className="space-y-4 mb-8">
                        <label className={`flex items-start p-6 rounded-xl border-2 cursor-pointer transition-all ${cardLogic === 'purchase' ? 'border-purple-600 bg-purple-50 dark:bg-purple-900/10' : 'border-gray-200 dark:border-gray-700 hover:border-purple-300'}`}>
                            <div className="flex-1">
                                <h4 className="font-bold text-gray-800 dark:text-white text-lg mb-1">Pela data da compra</h4>
                                <p className="text-gray-500 text-sm">Despesas contabilizadas no dia em que forem realizadas.</p>
                            </div>
                            <div className="relative ml-4 mt-1">
                                <input type="radio" name="cardLogic" className="sr-only" checked={cardLogic === 'purchase'} onChange={() => setCardLogic('purchase')} />
                                <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${cardLogic === 'purchase' ? 'border-purple-600' : 'border-gray-400'}`}>
                                    {cardLogic === 'purchase' && <div className="w-3 h-3 rounded-full bg-purple-600"></div>}
                                </div>
                            </div>
                        </label>

                        <label className={`flex items-start p-6 rounded-xl border-2 cursor-pointer transition-all ${cardLogic === 'invoice' ? 'border-purple-600 bg-purple-50 dark:bg-purple-900/10' : 'border-gray-200 dark:border-gray-700 hover:border-purple-300'}`}>
                            <div className="flex-1">
                                <h4 className="font-bold text-gray-800 dark:text-white text-lg mb-1">Pela data da fatura</h4>
                                <p className="text-gray-500 text-sm">Despesas contabilizadas apenas na data do vencimento da fatura.</p>
                            </div>
                            <div className="relative ml-4 mt-1">
                                <input type="radio" name="cardLogic" className="sr-only" checked={cardLogic === 'invoice'} onChange={() => setCardLogic('invoice')} />
                                <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${cardLogic === 'invoice' ? 'border-purple-600' : 'border-gray-400'}`}>
                                    {cardLogic === 'invoice' && <div className="w-3 h-3 rounded-full bg-purple-600"></div>}
                                </div>
                            </div>
                        </label>
                    </div>

                    <div className="flex justify-end">
                        <button 
                            onClick={() => setStep(4)}
                            className="px-8 py-3 rounded-full font-bold bg-purple-600 text-white hover:bg-purple-700 shadow-lg hover:shadow-purple-500/30 transition-all"
                        >
                            CONTINUAR <i className="fas fa-arrow-right ml-2"></i>
                        </button>
                    </div>
                </div>
            )}

            {/* STEP 4: VALORES */}
            {step === 4 && (
                <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl w-full max-w-4xl p-8 animate-fadeIn h-[90vh] flex flex-col">
                    <div className="mb-4 shrink-0">
                         <div className="flex justify-between items-start">
                             <button onClick={() => setStep(3)} className="text-gray-400 hover:text-purple-600 mb-4"><i className="fas fa-arrow-left mr-2"></i> Voltar</button>
                             <div className="text-right">
                                 <p className="text-sm text-gray-500">Disponível para orçar</p>
                                 <p className={`text-xl font-bold ${remainingToAllocate < 0 ? 'text-red-500' : 'text-green-600'}`}>
                                     {formatCurrency(remainingToAllocate)}
                                 </p>
                             </div>
                         </div>
                        <h2 className="text-2xl font-bold text-gray-800 dark:text-white">Defina os limites</h2>
                        <p className="text-gray-500">Distribua o valor planejado entre as categorias selecionadas.</p>
                    </div>

                    <div className="flex-1 overflow-y-auto custom-scrollbar space-y-4 pr-2">
                        {selectedCategories.map(catId => {
                            const category = CATEGORIES.find(c => c.id === catId);
                            if(!category) return null;
                            return (
                                <div key={catId} className="bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl p-6 flex items-center justify-between shadow-sm hover:border-purple-300 transition-colors">
                                    <div className="flex items-center">
                                        <div className="w-12 h-12 rounded-full flex items-center justify-center text-white mr-4 text-xl shadow-sm" style={{ backgroundColor: category.color }}>
                                            {category.icon}
                                        </div>
                                        <span className="font-bold text-lg text-gray-800 dark:text-white capitalize">{category.name}</span>
                                    </div>
                                    <div className="flex items-center gap-4">
                                        <div className="w-48">
                                            <label className="block text-xs text-gray-500 mb-1">Limite Mensal</label>
                                            <div className="relative">
                                                <span className="absolute left-0 bottom-2 text-purple-600 font-bold">R$</span>
                                                <input 
                                                    type="number" 
                                                    className="w-full pl-7 py-1 text-xl font-bold text-purple-600 border-b border-gray-300 dark:border-gray-500 bg-transparent outline-none focus:border-purple-600"
                                                    placeholder="0,00"
                                                    value={budgetValues[catId] || ''}
                                                    onChange={(e) => handleValueChange(catId, e.target.value)}
                                                />
                                            </div>
                                        </div>
                                        <button 
                                            onClick={() => removeCategory(catId)}
                                            className="text-gray-400 hover:text-red-500 p-2 transition-colors"
                                            title="Remover categoria"
                                        >
                                            <i className="fas fa-trash"></i>
                                        </button>
                                    </div>
                                </div>
                            )
                        })}
                         {selectedCategories.length === 0 && (
                            <div className="text-center py-10 text-gray-500">
                                <p>Nenhuma categoria selecionada.</p>
                                <button onClick={() => setStep(2)} className="text-purple-600 font-bold hover:underline mt-2">Selecionar Categorias</button>
                            </div>
                        )}
                    </div>
                    
                    <div className="mt-8 flex justify-end shrink-0">
                         <button 
                            onClick={() => setStep(5)}
                            disabled={selectedCategories.length === 0}
                            className={`px-8 py-3 rounded-full font-bold text-white transition-all flex items-center ${selectedCategories.length === 0 ? 'bg-gray-300 cursor-not-allowed' : 'bg-purple-600 hover:bg-purple-700 shadow-lg hover:shadow-purple-500/30'}`}
                        >
                            FINALIZAR <i className="fas fa-check ml-2"></i>
                        </button>
                    </div>
                </div>
            )}

            {/* STEP 5: SUCESSO */}
            {step === 5 && (
                <div className="bg-white dark:bg-gray-800 rounded-3xl shadow-2xl w-full max-w-lg p-12 text-center animate-bounce-in">
                    <div className="mb-8 relative inline-block">
                        <div className="absolute inset-0 bg-purple-200 rounded-full blur-xl opacity-50 animate-pulse"></div>
                         <img 
                            src="https://cdn-icons-png.flaticon.com/512/7486/7486754.png" 
                            alt="Success" 
                            className="w-40 h-40 object-contain relative z-10"
                            onError={(e) => { e.currentTarget.style.display = 'none'; }} 
                        />
                    </div>
                    <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-4">Parabéns! 🎉</h2>
                    <h3 className="text-xl font-medium text-gray-700 dark:text-gray-200 mb-4">Você criou seu planejamento mensal!</h3>
                    <p className="text-gray-500 mb-8 leading-relaxed">
                        Para te ajudar, enviaremos alertas quando seus gastos estiverem perto da meta planejada.
                    </p>
                    <button 
                        onClick={finishWizard}
                        className="w-full py-3.5 rounded-full font-bold bg-purple-600 text-white hover:bg-purple-700 shadow-lg hover:shadow-purple-500/30 transition-all"
                    >
                        VER PLANEJAMENTO
                    </button>
                </div>
            )}
        </div>
    );
};


// --- DASHBOARD SUB-COMPONENTS ---
const SummaryCard = ({ title, value, icon, iconBgClass }: any) => (
    <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 flex items-center justify-between">
        <div>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">{title}</p>
            <h3 className={`text-xl font-bold ${value < 0 ? 'text-red-500' : 'text-gray-800 dark:text-white'}`}>
                {formatCurrency(value)}
            </h3>
        </div>
        <div className={`w-12 h-12 rounded-full flex items-center justify-center text-xl shadow-md text-white ${iconBgClass}`}>
            {icon}
        </div>
    </div>
);


// --- MAIN COMPONENT ---

const Budgets = () => {
    const [isWizardOpen, setIsWizardOpen] = useState(false);
    const [budgets, setBudgets] = useState<Budget[]>(INITIAL_BUDGETS);
    const [currentDate, setCurrentDate] = useState(new Date());
    
    // Modal States
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingBudget, setEditingBudget] = useState<Budget | null>(null);
    const [modalForm, setModalForm] = useState({
        categoryId: '',
        limit: 0,
        alertEnabled: true,
        alertPercent: 80
    });

    // Month Selector State
    const [isMonthSelectorOpen, setIsMonthSelectorOpen] = useState(false);

    // Delete Confirmation State
    const [budgetToDelete, setBudgetToDelete] = useState<string | null>(null);

    // Date Navigation Handlers
    const handlePrevYear = () => {
        const newDate = new Date(currentDate);
        newDate.setFullYear(currentDate.getFullYear() - 1);
        setCurrentDate(newDate);
    };

    const handleNextYear = () => {
        const newDate = new Date(currentDate);
        newDate.setFullYear(currentDate.getFullYear() + 1);
        setCurrentDate(newDate);
    };

    const handleMonthSelect = (monthIndex: number) => {
        const newDate = new Date(currentDate);
        newDate.setMonth(monthIndex);
        setCurrentDate(newDate);
    };

    // Calculate Aggregated Data (DYNAMICALLY for current Month)
    const dashboardData = useMemo(() => {
        const currentMonthIdx = currentDate.getMonth();
        const currentYear = currentDate.getFullYear();
        const currentMonthStr = getMonthStr(currentDate);

        // Filter Budgets specific to the selected month
        const activeBudgets = budgets.filter(b => !b.month || b.month === currentMonthStr).map(budget => {
            // Sum expenses for this category in the current month
            const actualSpent = TRANSACTIONS.filter(t => 
                t.type === 'expense' &&
                t.categoryId === budget.categoryId &&
                new Date(t.date).getMonth() === currentMonthIdx &&
                new Date(t.date).getFullYear() === currentYear
            ).reduce((sum, t) => sum + t.amount, 0);

            return { ...budget, spent: actualSpent };
        });

        // 1. Calculate totals
        const totalPlanned = activeBudgets.reduce((sum, b) => sum + b.limit, 0);
        const totalSpent = activeBudgets.reduce((sum, b) => sum + b.spent, 0);
        const remaining = totalPlanned - totalSpent;
        const remainingPercent = totalPlanned > 0 ? (remaining / totalPlanned) * 100 : 0;
        
        // Income (Calculated)
        const income = TRANSACTIONS.filter(t => 
            t.type === 'income' &&
            new Date(t.date).getMonth() === currentMonthIdx &&
            new Date(t.date).getFullYear() === currentYear
        ).reduce((sum, t) => sum + t.amount, 0);

        const balance = income - totalPlanned;

        return {
            activeBudgets,
            totalPlanned,
            totalSpent,
            remaining,
            remainingPercent,
            income,
            balance,
            isEmpty: activeBudgets.length === 0
        };
    }, [budgets, currentDate]);

    const handleOpenModal = (budget?: Budget) => {
        if (budget) {
            setEditingBudget(budget);
            setModalForm({
                categoryId: budget.categoryId,
                limit: budget.limit,
                alertEnabled: true,
                alertPercent: 80
            });
        } else {
            setEditingBudget(null);
            setModalForm({
                categoryId: '',
                limit: 0,
                alertEnabled: true,
                alertPercent: 80
            });
        }
        setIsModalOpen(true);
    };

    const handleSaveBudget = () => {
        if (!modalForm.categoryId || modalForm.limit <= 0) {
            alert("Por favor, selecione uma categoria e defina um valor válido.");
            return;
        }

        const currentMonthStr = getMonthStr(currentDate);

        if (editingBudget) {
            setBudgets(prev => prev.map(b => b.id === editingBudget.id ? {
                ...b,
                limit: modalForm.limit
            } : b));
        } else {
            // Prevent duplicates for the same month
            const exists = budgets.some(b => b.categoryId === modalForm.categoryId && b.month === currentMonthStr);
            if (exists) {
                alert("Já existe um planejamento para esta categoria neste mês. Edite o existente.");
                return;
            }

            const newBudget: Budget = {
                id: Date.now().toString(),
                categoryId: modalForm.categoryId,
                limit: modalForm.limit,
                spent: 0,
                month: currentMonthStr
            };
            setBudgets(prev => [...prev, newBudget]);
        }
        setIsModalOpen(false);
    };

    const confirmDeleteBudget = (id: string) => {
        setBudgetToDelete(id);
    };

    const executeDeleteBudget = () => {
        if (budgetToDelete) {
            setBudgets(prev => prev.filter(b => b.id !== budgetToDelete));
            setBudgetToDelete(null);
        }
    };

    const handleWizardComplete = (newBudgets: Budget[]) => {
        // Assign the current month to the new budgets
        const currentMonthStr = getMonthStr(currentDate);
        const budgetsWithMonth = newBudgets.map(b => ({ ...b, month: currentMonthStr }));
        
        setBudgets(prev => [...prev, ...budgetsWithMonth]);
        setIsWizardOpen(false);
    };

    const copyFromPreviousMonth = () => {
        const prevDate = new Date(currentDate);
        prevDate.setMonth(prevDate.getMonth() - 1);
        const prevMonthStr = getMonthStr(prevDate);
        const currentMonthStr = getMonthStr(currentDate);

        const prevBudgets = budgets.filter(b => b.month === prevMonthStr);

        if (prevBudgets.length === 0) {
            alert(`Não foi encontrado nenhum planejamento em ${MONTHS_LIST[prevDate.getMonth()]} para copiar.`);
            return;
        }

        const newBudgets = prevBudgets.map(b => ({
            ...b,
            id: Date.now().toString() + Math.random(),
            month: currentMonthStr,
            spent: 0 // Reset spent
        }));

        setBudgets(prev => [...prev, ...newBudgets]);
    };

    return (
        <div className="space-y-6 relative">
            {isWizardOpen && <Wizard onComplete={handleWizardComplete} onCancel={() => setIsWizardOpen(false)} />}
            
            {/* HEADER */}
            <div className="flex flex-col md:flex-row justify-between items-center gap-4 bg-purple-600 text-white p-4 rounded-2xl shadow-lg -mx-2 sm:mx-0 relative z-20">
                <div className="flex items-center bg-white/20 rounded-lg px-3 py-1 hidden md:flex">
                   <button className="text-white hover:text-gray-200 font-semibold"><i className="fas fa-chart-pie mr-2"></i> Planejamento</button>
                </div>

                <div className="flex flex-col items-center w-full md:w-auto relative">
                    <div className="flex items-center justify-center space-x-4">
                        <button onClick={handlePrevYear} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-white/20 transition-colors text-white">
                             <i className="fas fa-chevron-left"></i>
                        </button>
                        
                        <button 
                            onClick={() => setIsMonthSelectorOpen(!isMonthSelectorOpen)}
                            className="flex items-center gap-2 px-3 py-1 rounded-lg hover:bg-white/20 transition-colors"
                        >
                            <span className="text-xl font-bold text-white capitalize">
                                {currentDate.toLocaleDateString('pt-BR', { month: 'long' })} {currentDate.getFullYear()}
                            </span>
                            <i className={`fas fa-chevron-down text-sm transition-transform duration-200 ${isMonthSelectorOpen ? 'rotate-180' : ''}`}></i>
                        </button>

                        <button onClick={handleNextYear} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-white/20 transition-colors text-white">
                             <i className="fas fa-chevron-right"></i>
                        </button>
                    </div>

                    {isMonthSelectorOpen && (
                        <>
                            <div className="fixed inset-0 z-10" onClick={() => setIsMonthSelectorOpen(false)}></div>
                            <div className="absolute top-full mt-2 z-20 bg-white dark:bg-gray-800 p-3 rounded-xl shadow-xl border border-gray-200 dark:border-gray-700 w-[320px] animate-slide-down origin-top">
                                <div className="grid grid-cols-4 gap-2">
                                    {MONTHS_LIST.map((m, idx) => (
                                        <button
                                            key={m}
                                            onClick={() => {
                                                handleMonthSelect(idx);
                                                setIsMonthSelectorOpen(false);
                                            }}
                                            className={`py-2 rounded-lg text-sm font-medium transition-all ${
                                                currentDate.getMonth() === idx
                                                    ? 'bg-purple-600 text-white shadow-md'
                                                    : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                                            }`}
                                        >
                                            {m}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </>
                    )}
                </div>

                {/* Hide "Novo Orçamento" button in header if list is empty, as the empty state has buttons */}
                {!dashboardData.isEmpty && (
                    <button 
                        onClick={() => handleOpenModal()}
                        className="bg-white text-purple-600 px-4 py-2 rounded-lg font-bold shadow-md hover:bg-gray-100 transition-colors flex items-center whitespace-nowrap"
                    >
                        <i className="fas fa-plus mr-2"></i> NOVO ORÇAMENTO
                    </button>
                )}
                 {dashboardData.isEmpty && <div className="w-[140px]"></div>} 
            </div>

            {/* EMPTY STATE */}
            {dashboardData.isEmpty ? (
                <div className="bg-white dark:bg-gray-800 rounded-3xl shadow-lg p-12 text-center min-h-[400px] flex flex-col items-center justify-center animate-fadeIn">
                    <div className="mb-6">
                         {/* Using a large icon as placeholder for the illustration */}
                        <i className="fas fa-magnifying-glass-chart text-8xl text-purple-200 dark:text-gray-700"></i>
                    </div>
                    <h3 className="text-xl font-bold text-gray-600 dark:text-gray-300 mb-8">
                        Nenhum orçamento definido para este mês.
                    </h3>
                    
                    <div className="space-y-4 w-full max-w-md">
                        <button 
                            onClick={() => setIsWizardOpen(true)}
                            className="w-full py-4 rounded-full bg-purple-600 text-white font-bold shadow-lg hover:bg-purple-700 hover:shadow-purple-500/30 transition-all transform hover:-translate-y-1"
                        >
                            DEFINIR NOVO PLANEJAMENTO
                        </button>
                        
                        <button 
                            onClick={copyFromPreviousMonth}
                            className="w-full py-3 rounded-full text-purple-600 dark:text-purple-400 font-bold hover:bg-purple-50 dark:hover:bg-purple-900/10 transition-colors uppercase text-sm"
                        >
                            COPIAR PLANEJAMENTO DO MÊS ANTERIOR
                        </button>
                    </div>
                </div>
            ) : (
                /* DASHBOARD CONTENT */
                <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
                    {/* LEFT PANEL (MAIN) */}
                    <div className="xl:col-span-3 space-y-6">
                        <Card className="p-6 border-t-4 border-purple-600">
                            <div className="flex flex-col md:flex-row justify-between items-end mb-4">
                                <div>
                                    <p className="text-gray-500 dark:text-gray-400 mb-1">Restam para gastar em {MONTHS_LIST[currentDate.getMonth()]}</p>
                                    <h2 className={`text-4xl font-bold ${dashboardData.remaining < 0 ? 'text-red-500' : 'text-gray-800 dark:text-white'}`}>
                                        {formatCurrency(dashboardData.remaining)}
                                    </h2>
                                    <p className="text-sm text-gray-400 mt-1">
                                        {formatCurrency(dashboardData.totalSpent)} de {formatCurrency(dashboardData.totalPlanned)} previstos
                                    </p>
                                </div>
                                <div className="flex items-center gap-2">
                                    <button className="p-2 text-gray-400 hover:text-gray-600"><i className="fas fa-ellipsis-v"></i></button>
                                </div>
                            </div>
                            
                            {/* Main Progress Bar */}
                            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-4 mb-2 overflow-hidden">
                                <div 
                                    className={`h-4 rounded-full transition-all duration-500 ${dashboardData.remainingPercent <= 0 ? 'bg-red-500' : 'bg-purple-600'}`} 
                                    style={{ width: `${Math.min(Math.max(100 - dashboardData.remainingPercent, 0), 100)}%` }}
                                ></div>
                            </div>
                            <div className="flex gap-6 mt-4 flex-wrap">
                                <div className="flex items-center text-xs font-medium text-gray-500">
                                    <div className="w-3 h-3 rounded-full bg-purple-600 mr-2"></div> Gasto Realizado
                                </div>
                                <div className="flex items-center text-xs font-medium text-gray-500">
                                    <div className="w-3 h-3 rounded-full bg-gray-200 dark:bg-gray-700 mr-2"></div> Disponível
                                </div>
                            </div>
                        </Card>
                        
                        {/* TABLE */}
                        <Card className="overflow-hidden p-0">
                            <div className="overflow-x-auto">
                                <table className="w-full text-left">
                                    <thead className="bg-gray-50 dark:bg-gray-700/50 text-gray-500 dark:text-gray-300 text-xs uppercase font-bold">
                                        <tr>
                                            <th className="p-4 pl-6">Categoria</th>
                                            <th className="p-4">Meta</th>
                                            <th className="p-4">Gasto Atual</th>
                                            <th className="p-4">Restante</th>
                                            <th className="p-4 text-right pr-6">Ações</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                                        {dashboardData.activeBudgets.map(budget => {
                                            const category = CATEGORIES.find(c => c.id === budget.categoryId);
                                            if(!category) return null;

                                            const spent = budget.spent;
                                            const remaining = budget.limit - spent;
                                            const progress = budget.limit > 0 ? (spent / budget.limit) * 100 : 0;
                                            const isOver = remaining < 0;

                                            return (
                                                <tr key={budget.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors group">
                                                    <td className="p-4 pl-6">
                                                        <div className="flex items-center">
                                                            <div className="w-10 h-10 rounded-full flex items-center justify-center text-white mr-3" style={{ backgroundColor: category.color }}>
                                                                {category.icon}
                                                            </div>
                                                            <span className="font-bold text-gray-700 dark:text-gray-200 capitalize">{category.name}</span>
                                                        </div>
                                                        {/* Mini Progress Bar */}
                                                        <div className="mt-2 w-full bg-gray-200 dark:bg-gray-700 rounded-full h-1.5 max-w-[150px]">
                                                            <div className={`h-1.5 rounded-full ${progress > 100 ? 'bg-red-500' : 'bg-green-500'}`} style={{ width: `${Math.min(progress, 100)}%` }}></div>
                                                        </div>
                                                    </td>
                                                    <td className="p-4 font-medium text-gray-800 dark:text-gray-300">{formatCurrency(budget.limit)}</td>
                                                    <td className="p-4 font-bold text-gray-800 dark:text-white">{formatCurrency(spent)}</td>
                                                    <td className={`p-4 font-medium ${isOver ? 'text-red-500' : 'text-green-500'}`}>
                                                        {formatCurrency(remaining)}
                                                    </td>
                                                    <td className="p-4 text-right pr-6">
                                                        <button 
                                                            onClick={() => handleOpenModal(budget)} 
                                                            className="text-gray-400 hover:text-purple-600 mr-3 transition-colors p-2 rounded-full hover:bg-purple-50 dark:hover:bg-purple-900/20"
                                                            title="Editar"
                                                        >
                                                            <i className="fas fa-pen"></i>
                                                        </button>
                                                        <button 
                                                            onClick={() => confirmDeleteBudget(budget.id)} 
                                                            className="text-gray-400 hover:text-red-500 transition-colors p-2 rounded-full hover:bg-red-50 dark:hover:bg-red-900/20"
                                                            title="Excluir"
                                                        >
                                                            <i className="fas fa-trash"></i>
                                                        </button>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </Card>
                    </div>

                    {/* RIGHT PANEL (SUMMARY) */}
                    <div className="xl:col-span-1 space-y-4">
                        <SummaryCard 
                            title="Receitas do mês" 
                            value={dashboardData.income} 
                            icon={ICONS_UI.arrowUp} 
                            iconBgClass="bg-green-500"
                        />
                        <SummaryCard 
                            title="Gastos planejados" 
                            value={dashboardData.totalPlanned} 
                            icon={ICONS_UI.arrowDown} 
                            iconBgClass="bg-red-500"
                        />
                        <SummaryCard 
                            title="Balanço planejado" 
                            value={dashboardData.balance} 
                            icon={ICONS_UI.scale} 
                            iconBgClass="bg-purple-600"
                        />
                    </div>
                </div>
            )}

            {/* CONFIRM DELETE MODAL */}
            {budgetToDelete && (
                <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setBudgetToDelete(null)}></div>
                    <div className="relative bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-sm p-6 text-center animate-bounce-in">
                        <div className="w-16 h-16 bg-red-100 dark:bg-red-900/30 text-red-500 rounded-full flex items-center justify-center text-2xl mx-auto mb-4">
                            <i className="fas fa-trash-alt"></i>
                        </div>
                        <h3 className="text-xl font-bold text-gray-800 dark:text-white mb-2">Excluir orçamento?</h3>
                        <p className="text-gray-500 mb-6 text-sm">Você tem certeza que deseja excluir este planejamento? Essa ação não pode ser desfeita.</p>
                        <div className="flex gap-3">
                            <button onClick={() => setBudgetToDelete(null)} className="flex-1 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700">
                                Cancelar
                            </button>
                            <button onClick={executeDeleteBudget} className="flex-1 py-2.5 bg-red-500 text-white rounded-lg font-bold hover:bg-red-600 shadow-md">
                                Sim, Excluir
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* MODAL (ADD/EDIT) */}
            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setIsModalOpen(false)}></div>
                    <div className="relative bg-white dark:bg-gray-800 rounded-t-3xl sm:rounded-3xl shadow-2xl w-full max-w-md overflow-hidden animate-slide-up sm:animate-fadeIn">
                        
                        <div className="p-6 pb-0 flex justify-between items-center">
                            <h3 className="text-xl font-bold text-gray-800 dark:text-white">
                                {editingBudget ? 'Editar planejamento' : 'Novo orçamento'}
                            </h3>
                            <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600"><i className="fas fa-times text-lg"></i></button>
                        </div>

                        <div className="p-6 space-y-6">
                            {/* Category Select/Display */}
                            {editingBudget ? (
                                <div className="flex items-center p-3 bg-gray-50 dark:bg-gray-700/50 rounded-xl border border-gray-100 dark:border-gray-600">
                                    {(() => {
                                        const cat = CATEGORIES.find(c => c.id === modalForm.categoryId);
                                        if (!cat) return null;
                                        return (
                                            <>
                                                <div className="w-10 h-10 rounded-full flex items-center justify-center text-white mr-3 shadow-sm" style={{ backgroundColor: cat.color }}>
                                                    {cat.icon}
                                                </div>
                                                <span className="font-bold text-lg text-gray-800 dark:text-white">{cat.name}</span>
                                            </>
                                        );
                                    })()}
                                </div>
                            ) : (
                                <div>
                                    <label className="block text-sm font-medium text-gray-500 mb-1">Categorias</label>
                                    <div className="relative">
                                        <select 
                                            value={modalForm.categoryId}
                                            onChange={(e) => setModalForm({...modalForm, categoryId: e.target.value})}
                                            className="w-full p-3 bg-gray-100 dark:bg-gray-700 rounded-xl appearance-none outline-none focus:ring-2 focus:ring-purple-500 border border-transparent focus:border-purple-500 transition-all"
                                        >
                                            <option value="">Selecione uma categoria</option>
                                            {CATEGORIES.filter(c => c.type === 'expense').map(c => (
                                                <option key={c.id} value={c.id}>{c.name}</option>
                                            ))}
                                        </select>
                                        <i className="fas fa-chevron-down absolute right-4 top-4 text-gray-400 pointer-events-none"></i>
                                    </div>
                                </div>
                            )}

                            {/* Amount Input */}
                            <div>
                                <label className="block text-sm font-medium text-gray-500 mb-1">Valor Limite</label>
                                <div className="relative">
                                    <span className="absolute left-0 bottom-2 text-purple-600 font-bold text-lg">R$</span>
                                    <input 
                                        type="number" 
                                        value={modalForm.limit}
                                        onChange={(e) => setModalForm({...modalForm, limit: parseFloat(e.target.value)})}
                                        className="w-full pl-8 py-2 text-2xl font-bold text-gray-800 dark:text-white border-b border-gray-300 dark:border-gray-600 bg-transparent outline-none focus:border-purple-600 transition-colors"
                                        placeholder="0,00"
                                    />
                                </div>
                            </div>

                            {/* Alert Slider */}
                            <div className="bg-gray-50 dark:bg-gray-700/30 p-4 rounded-xl border border-gray-100 dark:border-gray-700">
                                <div className="flex justify-between items-center mb-4">
                                    <span className="font-medium text-gray-700 dark:text-gray-200">Receber Alerta</span>
                                    <label className="relative inline-flex items-center cursor-pointer">
                                        <input type="checkbox" checked={modalForm.alertEnabled} onChange={(e) => setModalForm({...modalForm, alertEnabled: e.target.checked})} className="sr-only peer" />
                                        <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-purple-300 dark:peer-focus:ring-purple-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-purple-600"></div>
                                    </label>
                                </div>
                                
                                {modalForm.alertEnabled && (
                                    <div className="mt-6 relative pt-6 pb-2">
                                         <div className="relative w-full h-1 bg-purple-200 dark:bg-gray-600 rounded-full">
                                            <div className="absolute top-0 left-0 h-full bg-purple-600 rounded-full" style={{ width: `${modalForm.alertPercent}%` }}></div>
                                            
                                            <input 
                                                type="range" 
                                                min="1" 
                                                max="100" 
                                                value={modalForm.alertPercent}
                                                onChange={(e) => setModalForm({...modalForm, alertPercent: parseInt(e.target.value)})}
                                                className="absolute top-[-10px] left-0 w-full h-6 opacity-0 cursor-pointer z-20"
                                            />
                                            <div 
                                                className="absolute w-6 h-6 bg-purple-600 border-2 border-white rounded-full top-1/2 -translate-y-1/2 -translate-x-1/2 shadow-md z-10 flex items-center justify-center pointer-events-none"
                                                style={{ left: `${modalForm.alertPercent}%` }}
                                            >
                                            </div>
                                            
                                            <div 
                                                className="absolute -top-10 -translate-x-1/2 bg-purple-600 text-white text-xs font-bold px-2 py-1 rounded-lg shadow-sm pointer-events-none"
                                                style={{ left: `${modalForm.alertPercent}%` }}
                                            >
                                                {modalForm.alertPercent}%
                                                <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-purple-600 rotate-45"></div>
                                            </div>
                                         </div>
                                         
                                         <div className="flex justify-between mt-4 text-xs text-gray-400">
                                             <span>0%</span>
                                             <span>100%</span>
                                         </div>
                                    </div>
                                )}
                            </div>

                            <div className="flex gap-4 pt-4">
                                <button onClick={() => setIsModalOpen(false)} className="flex-1 py-3 border border-purple-600 text-purple-600 rounded-full font-bold hover:bg-purple-50 dark:hover:bg-purple-900/20 transition-colors">
                                    CANCELAR
                                </button>
                                <button onClick={handleSaveBudget} className="flex-1 py-3 bg-purple-600 text-white rounded-full font-bold hover:bg-purple-700 shadow-lg hover:shadow-purple-500/30 transition-all">
                                    SALVAR
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Budgets;
