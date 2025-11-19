
import React, { useMemo, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line } from 'recharts';
import Card from './common/Card';
import { TRANSACTIONS, CATEGORIES, ACCOUNTS } from '../constants';

const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 0 }).format(value);
};

const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white dark:bg-gray-700 p-3 border border-gray-200 dark:border-gray-600 rounded-md shadow-lg">
          <p className="font-bold text-gray-800 dark:text-gray-200">{label}</p>
          {payload.map((pld: any) => (
              <p key={pld.dataKey} style={{ color: pld.color }}>
                  {`${pld.name}: ${formatCurrency(pld.value)}`}
              </p>
          ))}
        </div>
      );
    }
    return null;
};

const Reports = () => {
    const [timeRange, setTimeRange] = useState('this-month');

    // Filter Logic
    const filteredTransactions = useMemo(() => {
        const now = new Date();
        const currentMonth = now.getMonth();
        const currentYear = now.getFullYear();

        return TRANSACTIONS.filter(t => {
            const tDate = new Date(t.date);
            
            if (timeRange === 'this-month') {
                return tDate.getMonth() === currentMonth && tDate.getFullYear() === currentYear;
            } else if (timeRange === 'last-3-months') {
                const threeMonthsAgo = new Date();
                threeMonthsAgo.setMonth(now.getMonth() - 3);
                return tDate >= threeMonthsAgo && tDate <= now;
            } else if (timeRange === 'this-year') {
                return tDate.getFullYear() === currentYear;
            }
            return true;
        });
    }, [timeRange]);

    const monthlyFlowData = useMemo(() => {
        const dataByMonth: { [key: string]: { name: string, Receitas: number, Despesas: number } } = {};
        
        // If "This Month" is selected, we might want to show daily breakdown or just the single bar.
        // For consistency in this specific chart type, we'll aggregate by month.
        // If the range is only one month, it will show one bar.
        
        filteredTransactions.forEach(t => {
            const month = new Date(t.date).toLocaleString('pt-BR', { month: 'short', year: '2-digit', timeZone: 'UTC' });
            if (!dataByMonth[month]) {
                dataByMonth[month] = { name: month, Receitas: 0, Despesas: 0 };
            }
            if (t.type === 'income') {
                dataByMonth[month].Receitas += t.amount;
            } else {
                dataByMonth[month].Despesas += t.amount;
            }
        });
        
        // Sort chronologically? The generic object iteration order isn't guaranteed, 
        // but for this demo we rely on simple object values. 
        // Ideally we sort keys based on date.
        return Object.values(dataByMonth);
    }, [filteredTransactions]);
    
    const balanceEvolutionData = useMemo(() => {
        let currentBalance = 0;
        const sortedTransactions = [...filteredTransactions].sort((a,b) => new Date(a.date).getTime() - new Date(b.date).getTime());
        
        return sortedTransactions.map(t => {
            currentBalance += t.type === 'income' ? t.amount : -t.amount;
            return {
                date: new Date(t.date).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', timeZone: 'UTC' }),
                Saldo: currentBalance,
            }
        });
    }, [filteredTransactions]);

    const handleExport = () => {
        // 1. Define CSV Headers
        const headers = ['ID', 'Data', 'Descrição', 'Categoria', 'Conta', 'Tipo', 'Valor', 'Status'];
        
        // 2. Map Data to CSV Rows
        const rows = filteredTransactions.map(t => {
            const categoryName = CATEGORIES.find(c => c.id === t.categoryId)?.name || 'Outros';
            const accountName = ACCOUNTS.find(a => a.id === t.accountId)?.name || 'Conta desconhecida';
            
            // Escape quotes inside strings and wrap in quotes to handle commas
            const safeDesc = `"${t.description.replace(/"/g, '""')}"`;
            const safeCat = `"${categoryName}"`;
            const safeAcc = `"${accountName}"`;
            
            return [
                t.id,
                t.date,
                safeDesc,
                safeCat,
                safeAcc,
                t.type === 'income' ? 'Receita' : 'Despesa',
                t.amount.toFixed(2), // Use dot for decimal in CSV standard usually, or localized
                t.status
            ].join(',');
        });

        // 3. Combine Headers and Rows
        const csvContent = [headers.join(','), ...rows].join('\n');

        // 4. Create Blob and Trigger Download
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `relatorio_financeiro_${timeRange}_${new Date().toISOString().split('T')[0]}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    return (
        <div className="space-y-8">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <h2 className="text-2xl font-bold text-gray-800 dark:text-white">Relatórios Financeiros</h2>
                <div className="flex items-center space-x-2 w-full sm:w-auto">
                    <select 
                        value={timeRange}
                        onChange={(e) => setTimeRange(e.target.value)}
                        className="bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 text-gray-700 dark:text-gray-200 focus:ring-2 focus:ring-primary-500 outline-none flex-1 sm:flex-none"
                    >
                        <option value="this-month">Este Mês</option>
                        <option value="last-3-months">Últimos 3 Meses</option>
                        <option value="this-year">Este Ano</option>
                    </select>
                     <button 
                        onClick={handleExport}
                        className="bg-primary-600 text-white px-4 py-2 rounded-lg font-semibold hover:bg-primary-700 transition-all shadow-md flex items-center justify-center whitespace-nowrap"
                    >
                        <i className="fas fa-file-csv mr-2"></i> Exportar CSV
                    </button>
                </div>
            </div>
            
            {filteredTransactions.length > 0 ? (
                <>
                    <Card title="Fluxo de Caixa (Período Selecionado)">
                        <ResponsiveContainer width="100%" height={400}>
                            <BarChart data={monthlyFlowData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(128, 128, 128, 0.2)" />
                                <XAxis dataKey="name" stroke="#888888" />
                                <YAxis tickFormatter={formatCurrency} stroke="#888888" />
                                <Tooltip content={<CustomTooltip />} />
                                <Legend />
                                <Bar dataKey="Receitas" fill="#22c55e" radius={[4, 4, 0, 0]} />
                                <Bar dataKey="Despesas" fill="#ef4444" radius={[4, 4, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </Card>
                    
                    <Card title="Evolução do Saldo">
                         <ResponsiveContainer width="100%" height={400}>
                            <LineChart data={balanceEvolutionData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="rgba(128, 128, 128, 0.2)" />
                                <XAxis dataKey="date" stroke="#888888" />
                                <YAxis tickFormatter={formatCurrency} stroke="#888888" />
                                <Tooltip content={<CustomTooltip />} />
                                <Legend />
                                <Line type="monotone" dataKey="Saldo" stroke="#3b82f6" strokeWidth={3} dot={{ r: 4, fill: '#3b82f6' }} activeDot={{ r: 8 }} />
                            </LineChart>
                        </ResponsiveContainer>
                    </Card>
                </>
            ) : (
                <div className="text-center py-20 bg-white dark:bg-gray-800 rounded-xl shadow border border-gray-100 dark:border-gray-700">
                    <i className="fas fa-chart-bar text-6xl text-gray-300 dark:text-gray-600 mb-4"></i>
                    <p className="text-gray-500 dark:text-gray-400 text-lg">Não há dados para o período selecionado.</p>
                </div>
            )}
        </div>
    );
};

export default Reports;
