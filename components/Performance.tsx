
import React, { useState, useMemo } from 'react';
import Card from './common/Card';
import { TRANSACTIONS } from '../constants';
import type { Category } from '../types';

const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
};

const formatPercent = (value: number) => {
    if (!isFinite(value) || isNaN(value)) return '0%';
    return `${value.toFixed(1)}%`;
};

const MONTHS_LIST = [
    "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
    "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
];

interface PerformanceProps {
    categories: Category[];
}

const Performance: React.FC<PerformanceProps> = ({ categories }) => {
    // Default to current date
    const [selectedDate, setSelectedDate] = useState(new Date());

    const handlePrevMonth = () => {
        const newDate = new Date(selectedDate);
        newDate.setMonth(selectedDate.getMonth() - 1);
        setSelectedDate(newDate);
    };

    const handleNextMonth = () => {
        const newDate = new Date(selectedDate);
        newDate.setMonth(selectedDate.getMonth() + 1);
        setSelectedDate(newDate);
    };

    // --- HELPER: Get Data for a specific month ---
    const getMonthData = (date: Date) => {
        const monthIdx = date.getMonth();
        const year = date.getFullYear();

        const monthTransactions = TRANSACTIONS.filter(t => {
            const tDate = new Date(t.date);
            // Only consider effective (paid) transactions
            return t.status === 'paid' && tDate.getMonth() === monthIdx && tDate.getFullYear() === year;
        });

        const income = monthTransactions
            .filter(t => t.type === 'income')
            .reduce((sum, t) => sum + t.amount, 0);

        const expenses = monthTransactions
            .filter(t => t.type === 'expense')
            .reduce((sum, t) => sum + t.amount, 0);

        const balance = income - expenses;
        
        // Economy %: (Income - Expenses) / Income * 100
        const economyPercent = income > 0 ? ((income - expenses) / income) * 100 : 0;

        // Expenses by Category
        const expensesByCategory: { [key: string]: number } = {};
        monthTransactions.filter(t => t.type === 'expense').forEach(t => {
            expensesByCategory[t.categoryId] = (expensesByCategory[t.categoryId] || 0) + t.amount;
        });

        const categoryRanking = Object.entries(expensesByCategory)
            .map(([id, amount]) => ({
                id,
                amount,
                percentOfIncome: income > 0 ? (amount / income) * 100 : 0
            }))
            .sort((a, b) => b.amount - a.amount);

        return {
            income,
            expenses,
            balance,
            economyPercent,
            categoryRanking
        };
    };

    // --- HELPER: Get Historical Average for a Category (Last 12 months) ---
    const getCategoryHistoricalAverage = (categoryId: string, referenceDate: Date) => {
        let sumPercentages = 0;
        let countMonths = 0;

        // Loop back 12 months
        for (let i = 1; i <= 12; i++) {
            const d = new Date(referenceDate);
            d.setMonth(d.getMonth() - i);
            
            const data = getMonthData(d);
            const catData = data.categoryRanking.find(c => c.id === categoryId);
            
            if (catData && catData.amount > 0) {
                sumPercentages += catData.percentOfIncome;
                countMonths++;
            }
        }

        return countMonths > 0 ? sumPercentages / countMonths : 0;
    };

    // --- CALCULATE METRICS ---
    const currentData = useMemo(() => getMonthData(selectedDate), [selectedDate]);
    
    const prevDate = new Date(selectedDate);
    prevDate.setMonth(selectedDate.getMonth() - 1);
    const prevData = useMemo(() => getMonthData(prevDate), [prevDate]);

    // 1. Economy Card Logic
    const economyVariation = (() => {
        if (prevData.economyPercent === 0) return 0;
        return ((currentData.economyPercent - prevData.economyPercent) / Math.abs(prevData.economyPercent)) * 100;
    })();

    // 2. Balance Card Logic
    const balanceVariation = (() => {
        if (prevData.balance === 0) return 0;
        return ((currentData.balance - prevData.balance) / Math.abs(prevData.balance)) * 100;
    })();

    // 3. Top Category Logic
    const topCategory = currentData.categoryRanking[0];
    const topCategoryDetails = topCategory ? categories.find(c => c.id === topCategory.id) : null;
    const topCategoryHistoryAvg = topCategory ? getCategoryHistoricalAverage(topCategory.id, selectedDate) : 0;

    // 4. Other Categories Logic (2nd, 3rd, 4th)
    const otherCategories = currentData.categoryRanking.slice(1, 4).map(item => ({
        ...item,
        details: categories.find(c => c.id === item.id)
    }));

    return (
        <div className="space-y-6">
            {/* Header & Navigation */}
            <div className="flex flex-col md:flex-row justify-between items-center bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700">
                <div>
                    <h2 className="text-2xl font-bold text-gray-800 dark:text-white flex items-center">
                        <i className="fas fa-gauge-high mr-3 text-primary-600"></i>
                        Meu Desempenho
                    </h2>
                    <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">Análise mensal de transações efetivadas.</p>
                </div>
                
                <div className="flex items-center gap-4 mt-4 md:mt-0 bg-gray-100 dark:bg-gray-700 p-1 rounded-full">
                    <button onClick={handlePrevMonth} className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-white dark:hover:bg-gray-600 text-gray-600 dark:text-gray-300 transition-shadow shadow-sm">
                        <i className="fas fa-chevron-left"></i>
                    </button>
                    <span className="font-bold text-gray-800 dark:text-white w-32 text-center uppercase text-sm">
                        {MONTHS_LIST[selectedDate.getMonth()]} <span className="font-normal text-gray-500 ml-1">{selectedDate.getFullYear()}</span>
                    </span>
                    <button onClick={handleNextMonth} className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-white dark:hover:bg-gray-600 text-gray-600 dark:text-gray-300 transition-shadow shadow-sm">
                        <i className="fas fa-chevron-right"></i>
                    </button>
                </div>
            </div>

            {currentData.income === 0 && currentData.expenses === 0 ? (
                <div className="bg-white dark:bg-gray-800 rounded-2xl p-12 text-center border border-gray-200 dark:border-gray-700">
                    <div className="w-20 h-20 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4 text-gray-400 text-3xl">
                        <i className="fas fa-chart-simple"></i>
                    </div>
                    <h3 className="text-xl font-bold text-gray-700 dark:text-gray-200">Sem dados suficientes</h3>
                    <p className="text-gray-500 mt-2">Cadastre e efetive suas receitas e despesas neste mês para visualizar o relatório.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    
                    {/* 1. ECONOMIA MENSAL */}
                    <Card className="relative overflow-hidden group hover:shadow-lg transition-shadow">
                        <div className="flex justify-between items-start mb-4">
                            <div>
                                <h3 className="text-gray-500 dark:text-gray-400 font-bold text-sm uppercase tracking-wider">Economia Mensal</h3>
                                <p className="text-xs text-gray-400 mt-1">% em relação aos ganhos</p>
                            </div>
                            <div className="w-10 h-10 rounded-full bg-green-100 dark:bg-green-900/30 text-green-600 flex items-center justify-center">
                                <i className="fas fa-piggy-bank"></i>
                            </div>
                        </div>
                        
                        <div className="flex items-end gap-3 mb-4">
                            <span className="text-4xl font-bold text-gray-800 dark:text-white">{formatPercent(currentData.economyPercent)}</span>
                        </div>

                        <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-3 text-sm">
                            <div className="flex items-center gap-2">
                                {economyVariation !== 0 ? (
                                    <span className={`font-bold ${economyVariation > 0 ? 'text-green-500' : 'text-red-500'}`}>
                                        <i className={`fas ${economyVariation > 0 ? 'fa-arrow-up' : 'fa-arrow-down'} mr-1`}></i>
                                        {Math.abs(economyVariation).toFixed(0)}%
                                    </span>
                                ) : (
                                    <span className="text-gray-400 font-bold">-</span>
                                )}
                                <span className="text-gray-500 dark:text-gray-400">
                                    {economyVariation > 0 ? 'a mais' : 'a menos'} que no mês anterior
                                </span>
                            </div>
                            <p className="text-xs text-gray-400 mt-1">
                                Mês anterior: {formatPercent(prevData.economyPercent)}
                            </p>
                        </div>
                    </Card>

                    {/* 2. BALANÇO MENSAL */}
                    <Card className="relative overflow-hidden group hover:shadow-lg transition-shadow">
                         <div className="flex justify-between items-start mb-4">
                            <div>
                                <h3 className="text-gray-500 dark:text-gray-400 font-bold text-sm uppercase tracking-wider">Balanço Mensal</h3>
                                <p className="text-xs text-gray-400 mt-1">Valor economizado em R$</p>
                            </div>
                            <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-600 flex items-center justify-center">
                                <i className="fas fa-scale-balanced"></i>
                            </div>
                        </div>

                        <div className="flex items-end gap-3 mb-4">
                            <span className={`text-4xl font-bold ${currentData.balance >= 0 ? 'text-gray-800 dark:text-white' : 'text-red-500'}`}>
                                {formatCurrency(currentData.balance)}
                            </span>
                        </div>

                        <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-3 text-sm">
                            <div className="flex items-center gap-2">
                                {balanceVariation !== 0 ? (
                                    <span className={`font-bold ${balanceVariation > 0 ? 'text-green-500' : 'text-red-500'}`}>
                                        <i className={`fas ${balanceVariation > 0 ? 'fa-arrow-up' : 'fa-arrow-down'} mr-1`}></i>
                                        {Math.abs(balanceVariation).toFixed(0)}%
                                    </span>
                                ) : (
                                    <span className="text-gray-400 font-bold">-</span>
                                )}
                                <span className="text-gray-500 dark:text-gray-400">
                                    {balanceVariation > 0 ? 'a mais' : 'a menos'} que no mês anterior
                                </span>
                            </div>
                            <p className="text-xs text-gray-400 mt-1">
                                Balanço anterior: {formatCurrency(prevData.balance)}
                            </p>
                        </div>
                    </Card>

                    {/* 3. CATEGORIA COM MAIORES GASTOS */}
                    <Card className="md:col-span-1 border-t-4 border-primary-500">
                        <h3 className="text-gray-500 dark:text-gray-400 font-bold text-sm uppercase tracking-wider mb-6">Categoria com maiores gastos</h3>
                        
                        {topCategory ? (
                            <div className="flex flex-col items-center text-center">
                                <div className="w-20 h-20 rounded-full flex items-center justify-center text-white text-3xl shadow-lg mb-4" style={{ backgroundColor: topCategoryDetails?.color || '#999' }}>
                                    {topCategoryDetails?.icon}
                                </div>
                                
                                <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-1">
                                    {topCategoryDetails?.name}
                                </h2>
                                <p className="text-xl font-medium text-primary-600 dark:text-primary-400 mb-6">
                                    {formatCurrency(topCategory.amount)}
                                </p>

                                <div className="w-full grid grid-cols-2 gap-4">
                                    <div className="bg-gray-50 dark:bg-gray-700/50 p-4 rounded-xl">
                                        <p className="text-2xl font-bold text-gray-800 dark:text-white">{formatPercent(topCategory.percentOfIncome)}</p>
                                        <p className="text-xs text-gray-500 dark:text-gray-400 uppercase font-bold mt-1">Dos ganhos do mês</p>
                                    </div>
                                    <div className="bg-gray-50 dark:bg-gray-700/50 p-4 rounded-xl">
                                        <p className="text-2xl font-bold text-gray-500 dark:text-gray-400">{formatPercent(topCategoryHistoryAvg)}</p>
                                        <p className="text-xs text-gray-500 dark:text-gray-400 uppercase font-bold mt-1">Média histórica (12m)</p>
                                    </div>
                                </div>
                                <p className="text-xs text-gray-400 mt-4 text-center italic">
                                    * Média histórica considera os meses com gastos registrados.
                                </p>
                            </div>
                        ) : (
                            <div className="text-center text-gray-400 py-10">
                                Nenhuma despesa registrada.
                            </div>
                        )}
                    </Card>

                    {/* 4. OUTRAS CATEGORIAS */}
                    <Card className="md:col-span-1">
                         <h3 className="text-gray-500 dark:text-gray-400 font-bold text-sm uppercase tracking-wider mb-6">Outras categorias com maiores gastos</h3>
                         
                         <div className="space-y-6">
                            {otherCategories.length > 0 ? (
                                otherCategories.map((cat, index) => (
                                    <div key={cat.id} className="relative">
                                        <div className="flex items-center justify-between mb-2 relative z-10">
                                            <div className="flex items-center gap-4">
                                                <div className="w-10 h-10 rounded-full text-white text-sm font-bold flex items-center justify-center shadow-sm shrink-0" style={{ backgroundColor: '#e5e7eb' }}>
                                                    <span className="text-gray-500 dark:text-gray-800 bg-gray-200 dark:bg-white w-full h-full rounded-full flex items-center justify-center border-2" style={{ borderColor: cat.details?.color }}>
                                                        #{index + 2}
                                                    </span>
                                                </div>
                                                <div>
                                                    <p className="font-bold text-gray-800 dark:text-white">{cat.details?.name}</p>
                                                    <p className="text-xs text-gray-500">{formatPercent(cat.percentOfIncome)} dos ganhos</p>
                                                </div>
                                            </div>
                                            <span className="font-bold text-gray-700 dark:text-gray-300">{formatCurrency(cat.amount)}</span>
                                        </div>
                                        {/* Progress Bar background */}
                                        <div className="w-full bg-gray-100 dark:bg-gray-700 h-2 rounded-full overflow-hidden">
                                            <div 
                                                className="h-full rounded-full opacity-60"
                                                style={{ width: `${cat.percentOfIncome}%`, backgroundColor: cat.details?.color }}
                                            ></div>
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <div className="text-center text-gray-400 py-10">
                                    Poucas categorias registradas.
                                </div>
                            )}
                         </div>

                         <div className="mt-8 pt-6 border-t border-gray-100 dark:border-gray-700 text-center">
                            <p className="text-sm text-gray-500">
                                <i className="fas fa-info-circle mr-1"></i>
                                O ranking considera a 2ª, 3ª e 4ª categoria com maiores despesas.
                            </p>
                         </div>
                    </Card>
                </div>
            )}
        </div>
    );
};

export default Performance;
