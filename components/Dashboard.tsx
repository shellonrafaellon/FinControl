
import React, { useMemo, useState } from 'react';
import Card from './common/Card';
import PieChartComponent from './common/PieChartComponent';
import { TRANSACTIONS, BUDGETS, GOALS, INVESTMENTS } from '../constants';
import type { Account, Category, DashboardConfig } from '../types';

interface DashboardProps {
    accounts: Account[];
    categories: Category[];
    config: DashboardConfig;
}

const formatCurrency = (value: number, currency: 'BRL' | 'USD' = 'BRL') => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: currency }).format(value);
};

const InfoCard: React.FC<{ title: string; value: string; icon: string; color: string; customIcon?: React.ReactNode }> = ({ title, value, icon, color, customIcon }) => (
    <Card className="flex items-center h-full">
        <div className={`p-3 rounded-full mr-4 shrink-0 ${color}`}>
            {customIcon ? <div className="text-white text-xl w-5 h-5 flex justify-center items-center">{customIcon}</div> : <i className={`fas ${icon} text-white text-xl`}></i>}
        </div>
        <div>
            <p className="text-sm text-gray-500 dark:text-gray-400 whitespace-nowrap">{title}</p>
            <p className="text-xl sm:text-2xl font-bold text-gray-800 dark:text-white">{value}</p>
        </div>
    </Card>
);

const ProgressBar: React.FC<{ value: number; colorClass: string }> = ({ value, colorClass }) => (
    <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2.5">
        <div className={`${colorClass} h-2.5 rounded-full`} style={{ width: `${value}%` }}></div>
    </div>
);

const MONTHS = [
    "JAN", "FEV", "MAR", "ABR", "MAI", "JUN", "JUL", "AGO", "SET", "OUT", "NOV", "DEZ"
];

const DOLLAR_RATE = 5.15; // Cotação fixa para exemplo

const Dashboard: React.FC<DashboardProps> = ({ accounts, categories, config }) => {
    const [selectedDate, setSelectedDate] = useState(new Date());
    const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);
    const [pickerYear, setPickerYear] = useState(selectedDate.getFullYear());

    const handleSelectMonth = (monthIndex: number) => {
        const newDate = new Date(pickerYear, monthIndex, 1);
        setSelectedDate(newDate);
        setIsDatePickerOpen(false);
    };

    const { totalBalance, monthlyIncome, monthlyExpenses, creditCardBill, totalInvestedBRL } = useMemo(() => {
        // Saldo total considera todas as contas (acumulado) - Using prop accounts
        const totalBalance = accounts.reduce((sum, acc) => sum + acc.balance, 0);
        
        // Receitas e Despesas filtram pelo mês selecionado
        const currentMonth = selectedDate.getMonth();
        const currentYear = selectedDate.getFullYear();

        const monthlyTransactions = TRANSACTIONS.filter(t => {
            const date = new Date(t.date);
            return date.getMonth() === currentMonth && date.getFullYear() === currentYear;
        });

        const monthlyIncome = monthlyTransactions
            .filter(t => t.type === 'income')
            .reduce((sum, t) => sum + t.amount, 0);
        
        const monthlyExpenses = monthlyTransactions
            .filter(t => t.type === 'expense')
            .reduce((sum, t) => sum + t.amount, 0);

        // Fatura cartão de crédito - Using prop accounts
        const creditCardBill = accounts
            .filter(acc => acc.type === 'credit_card' && acc.balance < 0)
            .reduce((sum, acc) => sum + Math.abs(acc.balance), 0);

        // Investimentos
        let investedSum = 0;
        INVESTMENTS.forEach(inv => {
            const total = inv.quantity * inv.currentPrice;
            if (inv.currency === 'USD') {
                investedSum += total * DOLLAR_RATE;
            } else {
                investedSum += total;
            }
        });

        return { totalBalance, monthlyIncome, monthlyExpenses, creditCardBill, totalInvestedBRL: investedSum };
    }, [selectedDate, accounts]); 

    const expenseChartData = useMemo(() => {
        const currentMonth = selectedDate.getMonth();
        const currentYear = selectedDate.getFullYear();

        const expenseByCategory = TRANSACTIONS
            .filter(t => {
                 const date = new Date(t.date);
                 return t.type === 'expense' && date.getMonth() === currentMonth && date.getFullYear() === currentYear;
            })
            .reduce((acc, transaction) => {
                const category = categories.find(c => c.id === transaction.categoryId);
                if (category) {
                    acc[category.name] = (acc[category.name] || 0) + transaction.amount;
                }
                return acc;
            }, {} as { [key: string]: number });
        
        const data = Object.entries(expenseByCategory).map(([name, value]) => ({
            name,
            value,
            color: categories.find(c => c.name === name)?.color || '#000000',
        }));

        return data.length > 0 ? data : [{ name: 'Sem dados', value: 1, color: '#e5e7eb' }];
    }, [selectedDate, categories]);

    const incomeChartData = useMemo(() => {
        const currentMonth = selectedDate.getMonth();
        const currentYear = selectedDate.getFullYear();

        const incomeByCategory = TRANSACTIONS
            .filter(t => {
                const date = new Date(t.date);
                return t.type === 'income' && date.getMonth() === currentMonth && date.getFullYear() === currentYear;
            })
            .reduce((acc, transaction) => {
                const category = categories.find(c => c.id === transaction.categoryId);
                if (category) {
                    acc[category.name] = (acc[category.name] || 0) + transaction.amount;
                }
                return acc;
            }, {} as { [key: string]: number });

        const data = Object.entries(incomeByCategory).map(([name, value]) => ({
            name,
            value,
            color: categories.find(c => c.name === name)?.color || '#000000',
        }));

        return data.length > 0 ? data : [{ name: 'Sem dados', value: 1, color: '#e5e7eb' }];
    }, [selectedDate, categories]);

    // Investment Breakdown Data
    const investmentBreakdown = useMemo(() => {
        let brlTotal = 0;
        let usdTotal = 0;

        INVESTMENTS.forEach(inv => {
            const val = inv.quantity * inv.currentPrice;
            if (inv.currency === 'USD') usdTotal += val * DOLLAR_RATE;
            else brlTotal += val;
        });
        const total = brlTotal + usdTotal;
        return { brlPercent: (brlTotal / total) * 100, usdPercent: (usdTotal / total) * 100, total };
    }, []);

    // Budgets for Selected Month
    const activeBudgets = useMemo(() => {
        const currentMonthStr = `${selectedDate.getFullYear()}-${String(selectedDate.getMonth() + 1).padStart(2, '0')}`;
        return BUDGETS.filter(b => b.month === currentMonthStr || !b.month);
    }, [selectedDate]);

    const monthLabel = selectedDate.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });

    return (
        <div className="space-y-6 relative">
             {/* Month Selector */}
             <div className="flex justify-center mb-6">
                <div className="relative inline-block">
                    <button 
                        onClick={() => setIsDatePickerOpen(true)}
                        className="flex items-center space-x-3 bg-gray-200 dark:bg-gray-700 px-5 py-2 rounded-full hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors text-gray-700 dark:text-gray-200 font-medium shadow-sm"
                    >
                        <span className="capitalize">{monthLabel}</span>
                        <i className="fas fa-chevron-down text-sm"></i>
                    </button>

                    {/* Date Picker Modal */}
                    {isDatePickerOpen && (
                        <>
                            <div className="fixed inset-0 z-40 bg-black/20 backdrop-blur-[1px]" onClick={() => setIsDatePickerOpen(false)}></div>
                            <div className="absolute top-12 left-1/2 transform -translate-x-1/2 z-50 w-80 bg-white dark:bg-gray-800 rounded-xl shadow-2xl overflow-hidden border border-gray-100 dark:border-gray-700">
                                <div className="bg-primary-600 p-4 text-white flex justify-between items-center">
                                    <button onClick={() => setPickerYear(pickerYear - 1)} className="hover:bg-white/20 p-1 rounded"><i className="fas fa-chevron-left"></i></button>
                                    <span className="font-bold text-lg">{pickerYear}</span>
                                    <button onClick={() => setPickerYear(pickerYear + 1)} className="hover:bg-white/20 p-1 rounded"><i className="fas fa-chevron-right"></i></button>
                                </div>
                                <div className="p-4 grid grid-cols-3 gap-3">
                                    {MONTHS.map((month, index) => {
                                        const isSelected = selectedDate.getMonth() === index && selectedDate.getFullYear() === pickerYear;
                                        
                                        return (
                                            <button
                                                key={month}
                                                onClick={() => handleSelectMonth(index)}
                                                className={`p-2 text-sm rounded-lg font-medium transition-all
                                                    ${isSelected 
                                                        ? 'text-primary-600 font-bold' 
                                                        : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'}
                                                `}
                                            >
                                                {month}
                                            </button>
                                        );
                                    })}
                                </div>
                                <div className="p-3 border-t border-gray-100 dark:border-gray-700 flex justify-between">
                                     <button onClick={() => setIsDatePickerOpen(false)} className="text-xs font-bold text-gray-500 hover:text-gray-700 px-3 py-1">CANCELAR</button>
                                     <button 
                                        onClick={() => {
                                            const now = new Date();
                                            setSelectedDate(now);
                                            setPickerYear(now.getFullYear());
                                            setIsDatePickerOpen(false);
                                        }} 
                                        className="text-xs font-bold text-primary-600 hover:text-primary-700 px-3 py-1"
                                    >
                                        MÊS ATUAL
                                    </button>
                                </div>
                            </div>
                        </>
                    )}
                </div>
            </div>

            {config.summaryCards && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                     <InfoCard title="Saldo em Conta" value={formatCurrency(totalBalance)} icon="fa-wallet" color="bg-blue-500" />
                     <InfoCard title="Total Investido" value={formatCurrency(totalInvestedBRL)} icon="fa-chart-line" color="bg-purple-600" />
                     <InfoCard title="Receitas" value={formatCurrency(monthlyIncome)} icon="fa-arrow-up" color="bg-green-500" />
                     <InfoCard title="Despesas" value={formatCurrency(monthlyExpenses)} icon="fa-arrow-down" color="bg-red-500" />
                     <InfoCard title="Fatura Cartão" value={formatCurrency(creditCardBill)} icon="fa-credit-card" color="bg-teal-600" />
                </div>
            )}
            
            {/* Investment Summary Card (Always show or add config? Keeping it always show for now as requested structure didn't specify it explicitly in removal list, but logical to keep) */}
            <Card className="py-4 px-6">
                <div className="flex flex-col md:flex-row justify-between items-center mb-3">
                    <div className="flex items-center mb-2 md:mb-0">
                        <div className="w-8 h-8 rounded-full bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 flex items-center justify-center mr-3">
                            <i className="fas fa-globe"></i>
                        </div>
                        <div>
                            <h3 className="font-bold text-gray-800 dark:text-white">Carteira de Investimentos</h3>
                            <p className="text-xs text-gray-500">Alocação Global (BRL vs USD)</p>
                        </div>
                    </div>
                    <div className="text-right">
                        <p className="font-bold text-gray-800 dark:text-white">{formatCurrency(investmentBreakdown.total)}</p>
                    </div>
                </div>
                <div className="w-full h-3 bg-gray-200 dark:bg-gray-700 rounded-full flex overflow-hidden">
                    <div 
                        className="h-full bg-green-500" 
                        style={{ width: `${investmentBreakdown.brlPercent}%` }}
                        title={`Brasil: ${investmentBreakdown.brlPercent.toFixed(1)}%`}
                    ></div>
                    <div 
                        className="h-full bg-blue-500" 
                        style={{ width: `${investmentBreakdown.usdPercent}%` }}
                        title={`EUA: ${investmentBreakdown.usdPercent.toFixed(1)}%`}
                    ></div>
                </div>
                <div className="flex justify-between mt-2 text-xs font-medium text-gray-500 dark:text-gray-400">
                    <div className="flex items-center">
                        <div className="w-2 h-2 rounded-full bg-green-500 mr-1"></div>
                        Brasil ({investmentBreakdown.brlPercent.toFixed(0)}%)
                    </div>
                    <div className="flex items-center">
                        <div className="w-2 h-2 rounded-full bg-blue-500 mr-1"></div>
                        Internacional ({investmentBreakdown.usdPercent.toFixed(0)}%)
                    </div>
                </div>
            </Card>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {config.expensesByCategory && (
                    <Card title="Despesas por Categoria" className="">
                        <PieChartComponent data={expenseChartData} />
                    </Card>
                )}

                {config.incomeByCategory && (
                    <Card title="Receitas por Categoria" className="">
                        <PieChartComponent data={incomeChartData} />
                    </Card>
                )}
            </div>
            
            <div className="grid grid-cols-1 gap-6">
                {(config.budgetSummary || config.goals) && (
                    <Card title="Metas e Orçamentos" className="">
                        <div className="space-y-6">
                            {config.budgetSummary && (
                                <div>
                                    <h4 className="font-semibold text-gray-600 dark:text-gray-300 mb-3">Orçamentos do Mês ({monthLabel})</h4>
                                    {activeBudgets.length > 0 ? (
                                        <div className="space-y-4">
                                            {activeBudgets.map(budget => {
                                                const category = categories.find(c => c.id === budget.categoryId);
                                                if (!category) return null;
                                                const progress = (budget.spent / budget.limit) * 100;
                                                return (
                                                    <div key={budget.id}>
                                                        <div className="flex justify-between items-center mb-1">
                                                            <div className="flex items-center">
                                                                <span className="w-6 h-6 mr-2 flex items-center justify-center" style={{color: category.color}}>{category.icon}</span>
                                                                <span>{category.name}</span>
                                                            </div>
                                                            <span className="text-sm font-medium">{formatCurrency(budget.spent)} / {formatCurrency(budget.limit)}</span>
                                                        </div>
                                                        <ProgressBar value={progress} colorClass={progress > 80 ? 'bg-red-500' : 'bg-primary-500'} />
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    ) : (
                                        <div className="text-center py-4 text-gray-500 text-sm">
                                            Nenhum orçamento definido para este mês.
                                        </div>
                                    )}
                                </div>
                            )}
                            
                            {config.goals && (
                                <div>
                                    <h4 className="font-semibold text-gray-600 dark:text-gray-300 mb-3">Metas Financeiras</h4>
                                    <div className="space-y-4">
                                        {GOALS.map(goal => {
                                            const progress = (goal.currentAmount / goal.targetAmount) * 100;
                                            return (
                                                <div key={goal.id}>
                                                    <div className="flex justify-between items-center mb-1">
                                                        <div className="flex items-center">
                                                            {/* Icon mapping needs adjustment if icons are strings in future updates, here keeping flexible */}
                                                            <span className="w-6 h-6 mr-2 text-yellow-500 flex items-center justify-center"><i className={`fas fa-${goal.icon}`}></i></span>
                                                            <span>{goal.name}</span>
                                                        </div>
                                                        <span className="text-sm font-medium">{Math.round(progress)}%</span>
                                                    </div>
                                                    <ProgressBar value={progress} colorClass="bg-yellow-500" />
                                                    <p className="text-xs text-right mt-1 text-gray-500">{formatCurrency(goal.currentAmount)} de {formatCurrency(goal.targetAmount)}</p>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}
                        </div>
                    </Card>
                )}

                {config.creditCardInfo && (
                    <Card title="Faturas de Cartão de Crédito (Detalhado)">
                        {accounts.filter(acc => acc.type === 'credit_card').map(card => (
                            <div key={card.id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg mb-2 border border-gray-100 dark:border-gray-600">
                                <div className="flex items-center">
                                    <span className="text-primary-500 text-2xl mr-4 w-8 flex justify-center">{card.icon}</span>
                                    <div>
                                        <p className="font-semibold text-gray-800 dark:text-gray-200">{card.name}</p>
                                        <p className="text-sm text-gray-500 dark:text-gray-400">Final {card.last4}</p>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <p className="font-bold text-red-500">{formatCurrency(Math.abs(card.balance))}</p>
                                    <p className="text-xs text-gray-500 dark:text-gray-400">Vencimento em 10/06</p>
                                </div>
                            </div>
                        ))}
                    </Card>
                )}
            </div>
        </div>
    );
};

export default Dashboard;
