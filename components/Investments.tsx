
import React, { useState, useMemo, useEffect } from 'react';
import Card from './common/Card';
import PieChartComponent from './common/PieChartComponent';
import { INVESTMENTS } from '../constants';
import type { Investment, Currency, InvestmentType, InvestmentTransaction } from '../types';

const DOLLAR_RATE = 5.15;
const COMMON_BROKERS = ['XP Investimentos', 'NuInvest', 'BTG Pactual', 'Rico', 'Clear', 'Avenue', 'Binance', 'Coinbase', 'Banco Inter', 'Ágora'];

const formatCurrency = (value: number, currency: Currency = 'BRL') => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: currency }).format(value);
};

const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('pt-BR', { timeZone: 'UTC' });
};

interface InvestmentRowProps {
    investment: Investment;
    onManage: (investment: Investment) => void;
}

const InvestmentRow: React.FC<InvestmentRowProps> = ({ investment, onManage }) => {
    const totalValue = investment.quantity * investment.currentPrice;
    const investedValue = investment.quantity * investment.averagePrice;
    const profit = totalValue - investedValue;
    const profitPercent = investedValue > 0 ? ((totalValue - investedValue) / investedValue) * 100 : 0;
    const isPositive = profit >= 0;

    return (
        <tr className="border-b border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors group">
            <td className="p-4">
                <div className="flex items-center cursor-pointer" onClick={() => onManage(investment)}>
                    <div className="w-10 h-10 flex items-center justify-center rounded-full mr-3 text-white shadow-sm" style={{ backgroundColor: investment.color || '#ccc' }}>
                        <i className={`fas ${
                            investment.type === 'crypto' ? 'fa-bitcoin' : 
                            investment.currency === 'USD' ? 'fa-earth-americas' : 'fa-chart-simple'
                        }`}></i>
                    </div>
                    <div>
                        <p className="font-bold text-gray-800 dark:text-gray-100 hover:text-primary-600 transition-colors">{investment.ticker}</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">{investment.name}</p>
                    </div>
                </div>
            </td>
            <td className="p-4 text-gray-700 dark:text-gray-300 hidden sm:table-cell">
                {investment.type === 'stock' ? 'Ação BR' :
                 investment.type === 'reit' ? 'FII' :
                 investment.type === 'treasury' ? 'Tesouro' :
                 investment.type === 'stock_us' ? 'Stock US' :
                 investment.type === 'crypto' ? 'Cripto' : 'Outro'}
            </td>
             <td className="p-4 text-gray-700 dark:text-gray-300 hidden md:table-cell">
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200">
                    {investment.broker}
                </span>
            </td>
            <td className="p-4 text-right">
                <p className="text-gray-800 dark:text-gray-200 font-medium">{investment.quantity}</p>
            </td>
            <td className="p-4 text-right hidden lg:table-cell">
                <p className="text-gray-800 dark:text-gray-200">{formatCurrency(investment.currentPrice, investment.currency)}</p>
                <p className="text-xs text-gray-400">Médio: {formatCurrency(investment.averagePrice, investment.currency)}</p>
            </td>
            <td className="p-4 text-right">
                <p className="font-bold text-gray-800 dark:text-white">{formatCurrency(totalValue, investment.currency)}</p>
                {investment.currency === 'USD' && (
                    <p className="text-xs text-gray-500">≈ {formatCurrency(totalValue * DOLLAR_RATE, 'BRL')}</p>
                )}
            </td>
            <td className="p-4 text-right">
                <span className={`text-sm font-bold ${isPositive ? 'text-green-500' : 'text-red-500'}`}>
                    {isPositive ? '+' : ''}{profitPercent.toFixed(2)}%
                </span>
                <p className={`text-xs ${isPositive ? 'text-green-600' : 'text-red-600'}`}>
                    {isPositive ? '+' : ''}{formatCurrency(profit, investment.currency)}
                </p>
            </td>
            <td className="p-4 text-right">
                <button 
                    onClick={() => onManage(investment)}
                    className="text-gray-400 hover:text-primary-600 dark:hover:text-primary-400 transition-colors p-2"
                    title="Gerenciar Movimentações"
                >
                    <i className="fas fa-exchange-alt"></i>
                </button>
            </td>
        </tr>
    );
};

const Investments = () => {
    const [investments, setInvestments] = useState<Investment[]>(INVESTMENTS);
    const [availableBrokers, setAvailableBrokers] = useState<string[]>(COMMON_BROKERS);
    
    // Modals
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [managedInvestmentId, setManagedInvestmentId] = useState<string | null>(null);
    
    // Withdrawal Flow States
    const [isWithdrawModalOpen, setIsWithdrawModalOpen] = useState(false);
    const [withdrawStep, setWithdrawStep] = useState<1 | 2 | 3>(1); // 1: Select Broker, 2: Select Asset, 3: Details
    const [withdrawData, setWithdrawData] = useState({
        broker: '',
        investmentId: '',
        quantity: '',
        price: '',
        date: new Date().toISOString().split('T')[0]
    });

    const [activeTab, setActiveTab] = useState<'all' | 'brl' | 'usd'>('all');

    // New Asset Form State
    const [formData, setFormData] = useState<Partial<Investment>>({
        name: '',
        ticker: '',
        type: 'stock',
        quantity: 0,
        averagePrice: 0,
        currentPrice: 0,
        currency: 'BRL',
        broker: ''
    });
    const [isCustomBroker, setIsCustomBroker] = useState(false);

    // Transaction Form State (Aporte/Retirada) for the Manage Modal
    const [transactionForm, setTransactionForm] = useState({
        type: 'buy' as 'buy' | 'sell',
        date: new Date().toISOString().split('T')[0],
        quantity: '',
        price: '',
        broker: '',
        isCustomBroker: false
    });

    const managedInvestment = useMemo(() => 
        investments.find(i => i.id === managedInvestmentId), 
    [investments, managedInvestmentId]);

    // --- WITHDRAWAL HELPERS ---
    
    // Step 1: Get brokers that have assets with quantity > 0
    const activeBrokers = useMemo(() => {
        const brokers = new Set<string>();
        investments.forEach(inv => {
            if (inv.quantity > 0 && inv.broker) {
                brokers.add(inv.broker);
            }
        });
        return Array.from(brokers);
    }, [investments]);

    // Step 2: Get assets for selected broker
    const assetsForWithdraw = useMemo(() => {
        return investments.filter(inv => inv.broker === withdrawData.broker && inv.quantity > 0);
    }, [investments, withdrawData.broker]);

    // Step 3: Selected Investment for details
    const selectedWithdrawInvestment = useMemo(() => {
        return investments.find(inv => inv.id === withdrawData.investmentId);
    }, [investments, withdrawData.investmentId]);

    const handleOpenWithdraw = () => {
        setWithdrawStep(1);
        setWithdrawData({
            broker: '',
            investmentId: '',
            quantity: '',
            price: '',
            date: new Date().toISOString().split('T')[0]
        });
        setIsWithdrawModalOpen(true);
    };

    const handleSelectWithdrawBroker = (broker: string) => {
        setWithdrawData(prev => ({ ...prev, broker }));
        setWithdrawStep(2);
    };

    const handleSelectWithdrawAsset = (investmentId: string) => {
        setWithdrawData(prev => ({ ...prev, investmentId }));
        setWithdrawStep(3);
    };

    const handleWithdrawSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedWithdrawInvestment) return;

        const qty = parseFloat(withdrawData.quantity);
        const price = parseFloat(withdrawData.price);

        if (isNaN(qty) || qty <= 0 || qty > selectedWithdrawInvestment.quantity) {
            alert('Quantidade inválida ou saldo insuficiente.');
            return;
        }

        // Create sell transaction
        const newTx: InvestmentTransaction = {
            id: Date.now().toString(),
            date: withdrawData.date,
            type: 'sell',
            quantity: qty,
            price: price,
            totalAmount: qty * price,
            broker: withdrawData.broker // Ensure historical consistency
        };

        // Update Investment
        const updatedInvestment = { ...selectedWithdrawInvestment };
        updatedInvestment.transactions = updatedInvestment.transactions ? [...updatedInvestment.transactions, newTx] : [newTx];
        updatedInvestment.transactions.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        updatedInvestment.quantity -= qty;

        // Update State
        setInvestments(prev => prev.map(inv => inv.id === updatedInvestment.id ? updatedInvestment : inv));
        
        setIsWithdrawModalOpen(false);
    };

    // --- EXISTING LOGIC ---

    // Reset transaction form when manage modal opens
    useEffect(() => {
        if (managedInvestment) {
            setTransactionForm({
                type: 'buy',
                date: new Date().toISOString().split('T')[0],
                quantity: '',
                price: '',
                broker: managedInvestment.broker,
                isCustomBroker: false
            });
        }
    }, [managedInvestment]);

    // Simulation Calculations
    const simulation = useMemo(() => {
        if (!managedInvestment) return null;
        
        const qty = parseFloat(transactionForm.quantity) || 0;
        const price = parseFloat(transactionForm.price) || 0;
        const isBuy = transactionForm.type === 'buy';

        let newQuantity = managedInvestment.quantity;
        let newAvgPrice = managedInvestment.averagePrice;
        let realizedProfit = 0;
        const totalOp = qty * price;

        if (isBuy) {
            const currentTotal = managedInvestment.quantity * managedInvestment.averagePrice;
            const newTotal = currentTotal + totalOp;
            newQuantity = managedInvestment.quantity + qty;
            newAvgPrice = newQuantity > 0 ? newTotal / newQuantity : 0;
        } else {
            newQuantity = managedInvestment.quantity - qty;
            if (newQuantity < 0) newQuantity = 0;
            // Profit for this chunk
            realizedProfit = (price - managedInvestment.averagePrice) * qty;
        }

        return {
            newQuantity,
            newAvgPrice,
            realizedProfit,
            totalOp
        };
    }, [transactionForm.quantity, transactionForm.price, transactionForm.type, managedInvestment]);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleBrokerSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const value = e.target.value;
        if (value === 'custom') {
            setIsCustomBroker(true);
            setFormData(prev => ({ ...prev, broker: '' }));
        } else {
            setIsCustomBroker(false);
            setFormData(prev => ({ ...prev, broker: value }));
        }
    };

    const handleTransactionBrokerSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const value = e.target.value;
        if (value === 'custom') {
            setTransactionForm(prev => ({ ...prev, isCustomBroker: true, broker: '' }));
        } else {
            setTransactionForm(prev => ({ ...prev, isCustomBroker: false, broker: value }));
        }
    };

    const handleAddSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const brokerName = formData.broker || 'Outra';
        
        if (isCustomBroker && brokerName && !availableBrokers.includes(brokerName)) {
            setAvailableBrokers(prev => [...prev, brokerName]);
        }

        const newInvestment: Investment = {
            id: Date.now().toString(),
            name: formData.name || '',
            ticker: formData.ticker?.toUpperCase() || '',
            type: formData.type as InvestmentType,
            quantity: Number(formData.quantity),
            averagePrice: Number(formData.averagePrice),
            currentPrice: Number(formData.currentPrice),
            currency: formData.currency as Currency,
            broker: brokerName,
            color: '#' + Math.floor(Math.random()*16777215).toString(16),
            transactions: [] // Init history
        };
        
        // Add initial buy transaction if quantity > 0
        if (newInvestment.quantity > 0) {
            const initialTx: InvestmentTransaction = {
                id: Date.now().toString() + 'tx',
                date: new Date().toISOString().split('T')[0],
                type: 'buy',
                quantity: newInvestment.quantity,
                price: newInvestment.averagePrice,
                totalAmount: newInvestment.quantity * newInvestment.averagePrice,
                broker: brokerName
            };
            newInvestment.transactions = [initialTx];
        }

        setInvestments([...investments, newInvestment]);
        setIsAddModalOpen(false);
        setIsCustomBroker(false);
        setFormData({ name: '', ticker: '', type: 'stock', quantity: 0, averagePrice: 0, currentPrice: 0, currency: 'BRL', broker: '' });
    };

    const handleTransactionSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!managedInvestment) return;

        const qty = parseFloat(transactionForm.quantity);
        const price = parseFloat(transactionForm.price);
        if (isNaN(qty) || isNaN(price) || qty <= 0) return;

        const type = transactionForm.type;
        const totalAmount = qty * price;
        const brokerName = transactionForm.broker || managedInvestment.broker;

        // Add new broker to list if custom
        if (transactionForm.isCustomBroker && brokerName && !availableBrokers.includes(brokerName)) {
            setAvailableBrokers(prev => [...prev, brokerName]);
        }
        
        const newTx: InvestmentTransaction = {
            id: Date.now().toString(),
            date: transactionForm.date,
            type,
            quantity: qty,
            price,
            totalAmount,
            broker: brokerName
        };

        const updatedInvestment = { ...managedInvestment };
        const history = updatedInvestment.transactions ? [...updatedInvestment.transactions] : [];
        history.push(newTx);
        
        // Sort history by date desc for display
        updatedInvestment.transactions = history.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

        // Recalculate Position
        if (type === 'buy') {
            // Weighted Average Price Logic
            const oldTotalValue = updatedInvestment.quantity * updatedInvestment.averagePrice;
            const newTotalValue = oldTotalValue + totalAmount;
            const newQuantity = updatedInvestment.quantity + qty;
            
            updatedInvestment.quantity = newQuantity;
            updatedInvestment.averagePrice = newQuantity > 0 ? newTotalValue / newQuantity : 0;
        } else {
            // Sell Logic (Reduces quantity, keeps average price same - typically)
            if (qty > updatedInvestment.quantity) {
                alert("Você não pode vender mais do que possui.");
                return;
            }
            updatedInvestment.quantity -= qty;
        }

        setInvestments(prev => prev.map(inv => inv.id === updatedInvestment.id ? updatedInvestment : inv));
        setTransactionForm(prev => ({ ...prev, type: 'buy', date: new Date().toISOString().split('T')[0], quantity: '', price: '' }));
    };

    // Stats Logic
    const stats = useMemo(() => {
        let totalBRL = 0;
        let totalUSD = 0;
        let costBRL = 0;
        let costUSD = 0;

        investments.forEach(inv => {
            if (inv.currency === 'USD') {
                totalUSD += inv.quantity * inv.currentPrice;
                costUSD += inv.quantity * inv.averagePrice;
            } else {
                totalBRL += inv.quantity * inv.currentPrice;
                costBRL += inv.quantity * inv.averagePrice;
            }
        });

        const totalConsolidated = totalBRL + (totalUSD * DOLLAR_RATE);
        const costConsolidated = costBRL + (costUSD * DOLLAR_RATE);
        const totalProfit = totalConsolidated - costConsolidated;
        const profitPercent = costConsolidated > 0 ? (totalProfit / costConsolidated) * 100 : 0;

        return { totalBRL, totalUSD, totalConsolidated, totalProfit, profitPercent };
    }, [investments]);

    // Charts Data
    const allocationData = useMemo(() => {
        const allocation: {[key: string]: number} = {};
        investments.forEach(inv => {
            const valInBRL = inv.currency === 'USD' ? (inv.quantity * inv.currentPrice * DOLLAR_RATE) : (inv.quantity * inv.currentPrice);
            const typeLabel = 
                inv.type === 'stock' ? 'Ações BR' :
                inv.type === 'stock_us' ? 'Stocks US' :
                inv.type === 'reit' ? 'FIIs' :
                inv.type === 'crypto' ? 'Cripto' : 
                inv.type === 'treasury' ? 'Renda Fixa' : 'Outros';
            
            allocation[typeLabel] = (allocation[typeLabel] || 0) + valInBRL;
        });

        return Object.entries(allocation).map(([name, value]) => ({
            name,
            value,
            color: 
                name === 'Ações BR' ? '#2563eb' : 
                name === 'Stocks US' ? '#0ea5e9' : 
                name === 'FIIs' ? '#f97316' : 
                name === 'Cripto' ? '#f59e0b' : 
                name === 'Renda Fixa' ? '#16a34a' : '#64748b'
        }));
    }, [investments]);

    const brokerAllocationData = useMemo(() => {
        const allocation: {[key: string]: number} = {};
        investments.forEach(inv => {
            const valInBRL = inv.currency === 'USD' ? (inv.quantity * inv.currentPrice * DOLLAR_RATE) : (inv.quantity * inv.currentPrice);
            const brokerName = inv.broker || 'Outras';
            allocation[brokerName] = (allocation[brokerName] || 0) + valInBRL;
        });

        const stringToColor = (str: string) => {
            let hash = 0;
            for (let i = 0; i < str.length; i++) {
                hash = str.charCodeAt(i) + ((hash << 5) - hash);
            }
            const c = (hash & 0x00FFFFFF).toString(16).toUpperCase();
            return '#' + "00000".substring(0, 6 - c.length) + c;
        };

        return Object.entries(allocation).map(([name, value]) => ({
            name,
            value,
            color: stringToColor(name)
        }));
    }, [investments]);

    const currencyData = useMemo(() => {
        const brl = stats.totalBRL;
        const usd = stats.totalUSD * DOLLAR_RATE;
        return [
            { name: 'Real (BRL)', value: brl, color: '#22c55e' },
            { name: 'Dólar (USD)', value: usd, color: '#3b82f6' }
        ];
    }, [stats]);

    const filteredInvestments = investments.filter(inv => {
        if (activeTab === 'brl') return inv.currency === 'BRL';
        if (activeTab === 'usd') return inv.currency === 'USD';
        return true;
    });

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <h2 className="text-2xl font-bold text-gray-800 dark:text-white">Meus Investimentos</h2>
                
                <div className="flex gap-3">
                     <button 
                        onClick={handleOpenWithdraw}
                        className="bg-red-500 hover:bg-red-600 text-white px-4 py-2.5 rounded-lg font-semibold transition-all shadow-md flex items-center text-sm"
                    >
                        <i className="fas fa-hand-holding-dollar mr-2"></i> Nova Retirada
                    </button>

                    <button 
                        onClick={() => {
                            setIsAddModalOpen(true);
                            setIsCustomBroker(false);
                        }}
                        className="bg-primary-600 hover:bg-primary-700 text-white px-4 py-2.5 rounded-lg font-semibold transition-all shadow-md flex items-center text-sm"
                    >
                        <i className="fas fa-plus mr-2"></i> Novo Ativo
                    </button>
                </div>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Net Worth */}
                <div className="bg-gradient-to-br from-primary-800 to-primary-600 rounded-2xl p-6 text-white shadow-lg col-span-1 md:col-span-3 lg:col-span-1 relative overflow-hidden">
                    <div className="absolute right-0 top-0 opacity-10 transform translate-x-4 -translate-y-4">
                        <i className="fas fa-gem text-9xl"></i>
                    </div>
                    <p className="text-primary-100 font-medium mb-1">Patrimônio Total Estimado (BRL)</p>
                    <h3 className="text-4xl font-bold mb-4">{formatCurrency(stats.totalConsolidated)}</h3>
                    
                    <div className="flex items-center space-x-4">
                        <div className={`px-3 py-1 rounded-full bg-white/20 text-sm font-bold flex items-center ${stats.totalProfit >= 0 ? 'text-green-300' : 'text-red-300'}`}>
                            <i className={`fas ${stats.totalProfit >= 0 ? 'fa-arrow-up' : 'fa-arrow-down'} mr-2`}></i>
                            {stats.profitPercent.toFixed(2)}%
                        </div>
                        <span className="text-sm text-primary-100 opacity-80">Rentabilidade Geral</span>
                    </div>
                    <p className="text-xs mt-4 opacity-60">* Dólar cotado a {formatCurrency(DOLLAR_RATE)}</p>
                </div>

                {/* Wallets */}
                <Card className="flex flex-col justify-center border-l-4 border-green-500">
                    <div className="flex items-center justify-between mb-2">
                        <h4 className="text-gray-500 font-bold text-sm uppercase">Carteira Brasil</h4>
                        <img src="https://flagcdn.com/w40/br.png" alt="Brazil" className="w-6 rounded shadow-sm" />
                    </div>
                    <p className="text-3xl font-bold text-gray-800 dark:text-white">{formatCurrency(stats.totalBRL)}</p>
                    <p className="text-sm text-gray-500 mt-1">{investments.filter(i => i.currency === 'BRL').length} ativos</p>
                </Card>

                <Card className="flex flex-col justify-center border-l-4 border-blue-500">
                    <div className="flex items-center justify-between mb-2">
                        <h4 className="text-gray-500 font-bold text-sm uppercase">Carteira EUA / Crypto</h4>
                        <div className="flex space-x-1">
                             <img src="https://flagcdn.com/w40/us.png" alt="USA" className="w-6 rounded shadow-sm" />
                        </div>
                    </div>
                    <p className="text-3xl font-bold text-gray-800 dark:text-white">{formatCurrency(stats.totalUSD, 'USD')}</p>
                    <p className="text-sm text-green-600 mt-1 font-medium">≈ {formatCurrency(stats.totalUSD * DOLLAR_RATE, 'BRL')}</p>
                </Card>
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                 <Card title="Alocação por Classe">
                    <PieChartComponent data={allocationData} />
                 </Card>
                 <Card title="Alocação por Corretora">
                    <PieChartComponent data={brokerAllocationData} />
                 </Card>
                 <Card title="Exposição Cambial">
                    <PieChartComponent data={currencyData} />
                 </Card>
            </div>

            {/* Table */}
            <Card className="overflow-hidden">
                <div className="flex items-center justify-between mb-6">
                    <h3 className="text-lg font-bold text-gray-800 dark:text-white">Meus Ativos</h3>
                    <div className="flex bg-gray-100 dark:bg-gray-700 rounded-lg p-1">
                        <button onClick={() => setActiveTab('all')} className={`px-4 py-1.5 text-sm font-medium rounded-md transition-all ${activeTab === 'all' ? 'bg-white dark:bg-gray-600 shadow-sm text-gray-900 dark:text-white' : 'text-gray-500 dark:text-gray-400'}`}>Todos</button>
                        <button onClick={() => setActiveTab('brl')} className={`px-4 py-1.5 text-sm font-medium rounded-md transition-all ${activeTab === 'brl' ? 'bg-white dark:bg-gray-600 shadow-sm text-gray-900 dark:text-white' : 'text-gray-500 dark:text-gray-400'}`}>Brasil</button>
                        <button onClick={() => setActiveTab('usd')} className={`px-4 py-1.5 text-sm font-medium rounded-md transition-all ${activeTab === 'usd' ? 'bg-white dark:bg-gray-600 shadow-sm text-gray-900 dark:text-white' : 'text-gray-500 dark:text-gray-400'}`}>Internacional</button>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className="bg-gray-50 dark:bg-gray-700/50 border-b border-gray-200 dark:border-gray-700">
                            <tr>
                                <th className="p-4 font-semibold text-gray-600 dark:text-gray-300 text-xs uppercase">Ativo</th>
                                <th className="p-4 font-semibold text-gray-600 dark:text-gray-300 text-xs uppercase hidden sm:table-cell">Tipo</th>
                                <th className="p-4 font-semibold text-gray-600 dark:text-gray-300 text-xs uppercase hidden md:table-cell">Corretora</th>
                                <th className="p-4 font-semibold text-gray-600 dark:text-gray-300 text-xs uppercase text-right">Qtd.</th>
                                <th className="p-4 font-semibold text-gray-600 dark:text-gray-300 text-xs uppercase text-right hidden lg:table-cell">Preço</th>
                                <th className="p-4 font-semibold text-gray-600 dark:text-gray-300 text-xs uppercase text-right">Total</th>
                                <th className="p-4 font-semibold text-gray-600 dark:text-gray-300 text-xs uppercase text-right">Rentab.</th>
                                <th className="p-4 font-semibold text-gray-600 dark:text-gray-300 text-xs uppercase text-right">Ações</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                            {filteredInvestments.map(inv => (
                                <InvestmentRow key={inv.id} investment={inv} onManage={(i) => setManagedInvestmentId(i.id)} />
                            ))}
                        </tbody>
                    </table>
                </div>
            </Card>

            {/* --- MODAL DE RETIRADA (WIZARD) --- */}
            {isWithdrawModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setIsWithdrawModalOpen(false)}></div>
                    <div className="relative bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col max-h-[90vh]">
                        
                        {/* Header */}
                        <div className="bg-red-600 p-4 flex justify-between items-center text-white shrink-0">
                            <div className="flex items-center">
                                {withdrawStep > 1 && (
                                    <button onClick={() => setWithdrawStep(prev => Math.max(1, prev - 1) as any)} className="mr-3 hover:bg-white/20 p-1 rounded-full">
                                        <i className="fas fa-arrow-left"></i>
                                    </button>
                                )}
                                <h3 className="font-bold text-lg">Realizar Retirada</h3>
                            </div>
                            <button onClick={() => setIsWithdrawModalOpen(false)} className="hover:bg-white/20 p-1 rounded-full">
                                <i className="fas fa-times"></i>
                            </button>
                        </div>

                        {/* Step Indicator */}
                        <div className="bg-gray-100 dark:bg-gray-700 px-4 py-2 flex justify-between items-center text-xs font-medium text-gray-500 dark:text-gray-400 border-b border-gray-200 dark:border-gray-600">
                            <span className={`${withdrawStep >= 1 ? 'text-red-600 font-bold' : ''}`}>1. Corretora</span>
                            <div className="h-px w-8 bg-gray-300 dark:bg-gray-600"></div>
                            <span className={`${withdrawStep >= 2 ? 'text-red-600 font-bold' : ''}`}>2. Ativo</span>
                            <div className="h-px w-8 bg-gray-300 dark:bg-gray-600"></div>
                            <span className={`${withdrawStep >= 3 ? 'text-red-600 font-bold' : ''}`}>3. Valor</span>
                        </div>

                        <div className="p-6 overflow-y-auto custom-scrollbar flex-1">
                            {/* STEP 1: SELECT BROKER */}
                            {withdrawStep === 1 && (
                                <div className="space-y-4">
                                    <p className="text-center text-gray-700 dark:text-gray-200 font-medium mb-4">De qual corretora você deseja retirar?</p>
                                    {activeBrokers.length > 0 ? (
                                        <div className="grid grid-cols-1 gap-3">
                                            {activeBrokers.map(broker => (
                                                <button 
                                                    key={broker}
                                                    onClick={() => handleSelectWithdrawBroker(broker)}
                                                    className="flex items-center justify-between p-4 border border-gray-200 dark:border-gray-600 rounded-xl hover:border-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-all group text-left"
                                                >
                                                    <span className="font-bold text-gray-800 dark:text-white">{broker}</span>
                                                    <i className="fas fa-chevron-right text-gray-300 group-hover:text-red-500"></i>
                                                </button>
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="text-center py-8 text-gray-500">
                                            <i className="fas fa-wallet text-4xl mb-2 opacity-30"></i>
                                            <p>Nenhuma corretora com saldo disponível.</p>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* STEP 2: SELECT ASSET */}
                            {withdrawStep === 2 && (
                                <div className="space-y-4">
                                    <div className="text-center mb-4">
                                        <span className="text-xs uppercase text-gray-500 font-bold tracking-wider">Corretora Selecionada</span>
                                        <p className="text-gray-800 dark:text-white font-bold text-lg">{withdrawData.broker}</p>
                                    </div>
                                    <p className="text-sm text-gray-600 dark:text-gray-300 mb-2">Selecione o ativo para retirada:</p>
                                    <div className="space-y-3">
                                        {assetsForWithdraw.map(inv => (
                                            <button 
                                                key={inv.id}
                                                onClick={() => handleSelectWithdrawAsset(inv.id)}
                                                className="w-full flex items-center p-3 border border-gray-200 dark:border-gray-600 rounded-xl hover:border-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-all"
                                            >
                                                <div className="w-10 h-10 flex items-center justify-center rounded-full mr-3 text-white text-sm font-bold shadow-sm shrink-0" style={{ backgroundColor: inv.color || '#ccc' }}>
                                                    {inv.ticker.substring(0, 2)}
                                                </div>
                                                <div className="text-left flex-1">
                                                    <p className="font-bold text-gray-800 dark:text-white">{inv.ticker}</p>
                                                    <p className="text-xs text-gray-500">{inv.name}</p>
                                                </div>
                                                <div className="text-right">
                                                    <p className="text-sm font-bold text-gray-700 dark:text-gray-200">{inv.quantity}</p>
                                                    <p className="text-xs text-gray-500">Qtd. Disp.</p>
                                                </div>
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* STEP 3: DETAILS FORM */}
                            {withdrawStep === 3 && selectedWithdrawInvestment && (
                                <form onSubmit={handleWithdrawSubmit} className="space-y-5">
                                    <div className="bg-gray-50 dark:bg-gray-700/50 p-4 rounded-xl border border-gray-200 dark:border-gray-600 flex items-center">
                                        <div className="w-12 h-12 flex items-center justify-center rounded-full mr-4 text-white text-lg shadow-sm shrink-0" style={{ backgroundColor: selectedWithdrawInvestment.color }}>
                                            <i className={`fas ${selectedWithdrawInvestment.type === 'crypto' ? 'fa-bitcoin' : 'fa-chart-simple'}`}></i>
                                        </div>
                                        <div>
                                            <h4 className="font-bold text-gray-800 dark:text-white text-lg">{selectedWithdrawInvestment.ticker}</h4>
                                            <p className="text-sm text-gray-500">{selectedWithdrawInvestment.broker}</p>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">Qtd. Retirada</label>
                                            <input 
                                                type="number" 
                                                step="0.000001" 
                                                required 
                                                max={selectedWithdrawInvestment.quantity}
                                                value={withdrawData.quantity} 
                                                onChange={(e) => setWithdrawData({...withdrawData, quantity: e.target.value})} 
                                                className="w-full p-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 focus:ring-2 focus:ring-red-500 outline-none dark:text-white text-lg font-semibold"
                                                placeholder="0.00"
                                            />
                                            <p className="text-xs text-gray-500 mt-1 text-right">Max: {selectedWithdrawInvestment.quantity}</p>
                                        </div>
                                        <div>
                                            <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">Preço de Venda</label>
                                            <input 
                                                type="number" 
                                                step="0.01" 
                                                required 
                                                value={withdrawData.price} 
                                                onChange={(e) => setWithdrawData({...withdrawData, price: e.target.value})} 
                                                className="w-full p-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 focus:ring-2 focus:ring-red-500 outline-none dark:text-white text-lg font-semibold"
                                                placeholder="0.00"
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">Data</label>
                                        <input 
                                            type="date" 
                                            required 
                                            value={withdrawData.date} 
                                            onChange={(e) => setWithdrawData({...withdrawData, date: e.target.value})} 
                                            className="w-full p-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 focus:ring-2 focus:ring-red-500 outline-none dark:text-white"
                                        />
                                    </div>

                                    <div className="bg-red-50 dark:bg-red-900/20 p-3 rounded-lg border border-red-100 dark:border-red-800 flex justify-between items-center">
                                        <span className="text-red-800 dark:text-red-300 font-medium text-sm">Total da Retirada:</span>
                                        <span className="text-red-700 dark:text-red-200 font-bold text-xl">
                                            {formatCurrency((parseFloat(withdrawData.quantity) || 0) * (parseFloat(withdrawData.price) || 0), selectedWithdrawInvestment.currency)}
                                        </span>
                                    </div>

                                    <button 
                                        type="submit" 
                                        className="w-full py-3.5 bg-red-600 hover:bg-red-700 text-white font-bold rounded-lg shadow-lg shadow-red-600/30 transition-all transform hover:-translate-y-0.5"
                                    >
                                        CONFIRMAR RETIRADA
                                    </button>
                                </form>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* ADD INVESTMENT MODAL (EXISTING) */}
            {isAddModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setIsAddModalOpen(false)}></div>
                    <div className="relative bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
                        <div className="bg-primary-800 p-5 flex justify-between items-center shrink-0">
                            <h3 className="text-white font-bold text-xl flex items-center">
                                <i className="fas fa-chart-line mr-2"></i>
                                Cadastrar Novo Ativo
                            </h3>
                            <button onClick={() => setIsAddModalOpen(false)} className="text-white/80 hover:text-white">
                                <i className="fas fa-times text-xl"></i>
                            </button>
                        </div>
                        
                        <form onSubmit={handleAddSubmit} className="p-6 overflow-y-auto custom-scrollbar space-y-4">
                            <div className="flex bg-gray-100 dark:bg-gray-700 p-1 rounded-lg mb-4">
                                <button type="button" onClick={() => setFormData({...formData, currency: 'BRL'})} className={`flex-1 py-2 rounded-md text-sm font-bold transition-all ${formData.currency === 'BRL' ? 'bg-white dark:bg-gray-600 shadow text-green-600' : 'text-gray-500'}`}>Real (BRL)</button>
                                <button type="button" onClick={() => setFormData({...formData, currency: 'USD'})} className={`flex-1 py-2 rounded-md text-sm font-bold transition-all ${formData.currency === 'USD' ? 'bg-white dark:bg-gray-600 shadow text-blue-600' : 'text-gray-500'}`}>Dólar (USD)</button>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Ticker / Código</label>
                                    <input type="text" name="ticker" required value={formData.ticker} onChange={handleInputChange} className="w-full p-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white uppercase focus:ring-2 focus:ring-primary-500 outline-none" placeholder="Ex: PETR4" />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Tipo</label>
                                    <select name="type" value={formData.type} onChange={handleInputChange} className="w-full p-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none">
                                        <option value="stock">Ação BR</option>
                                        <option value="reit">Fundo Imobiliário (FII)</option>
                                        <option value="treasury">Tesouro Direto</option>
                                        <option value="stock_us">Stock (EUA)</option>
                                        <option value="crypto">Criptomoeda</option>
                                        <option value="etf">ETF</option>
                                    </select>
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Nome do Ativo</label>
                                <input type="text" name="name" required value={formData.name} onChange={handleInputChange} className="w-full p-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none" placeholder="Ex: Petrobras PN" />
                            </div>

                             {/* BROKER SELECTION */}
                             <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Corretora / Exchange</label>
                                <div className="relative">
                                    <select
                                        name="brokerSelect"
                                        value={isCustomBroker ? 'custom' : formData.broker}
                                        onChange={handleBrokerSelect}
                                        className="w-full p-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none appearance-none"
                                    >
                                        <option value="" disabled>Selecione uma corretora</option>
                                        {availableBrokers.map(broker => (
                                            <option key={broker} value={broker}>{broker}</option>
                                        ))}
                                        <option value="custom" className="font-bold text-primary-600">+ Outra (Adicionar nova)</option>
                                    </select>
                                    <i className="fas fa-chevron-down absolute right-3 top-4 text-gray-400 text-xs pointer-events-none"></i>
                                </div>
                                
                                {isCustomBroker && (
                                    <div className="mt-2 animate-fadeIn">
                                        <input type="text" name="broker" autoFocus required value={formData.broker} onChange={handleInputChange} className="w-full p-3 rounded-lg border border-primary-300 dark:border-primary-700 bg-primary-50 dark:bg-primary-900/20 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none" placeholder="Digite o nome da nova corretora..." />
                                    </div>
                                )}
                            </div>

                            <div className="grid grid-cols-3 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Quantidade</label>
                                    <input type="number" name="quantity" step="0.000001" required value={formData.quantity} onChange={handleInputChange} className="w-full p-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none" />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Preço Médio</label>
                                    <input type="number" name="averagePrice" step="0.01" required value={formData.averagePrice} onChange={handleInputChange} className="w-full p-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none" />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Cotação Atual</label>
                                    <input type="number" name="currentPrice" step="0.01" required value={formData.currentPrice} onChange={handleInputChange} className="w-full p-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none" />
                                </div>
                            </div>

                            <button type="submit" className="w-full py-3 mt-4 bg-primary-600 hover:bg-primary-700 text-white font-bold rounded-lg shadow-lg transition-all">
                                Salvar
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {/* MANAGE TRANSACTIONS MODAL (EXISTING) */}
            {managedInvestment && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setManagedInvestmentId(null)}></div>
                    <div className="relative bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
                        
                        {/* Header */}
                        <div className="bg-gray-900 dark:bg-gray-950 p-6 flex justify-between items-start shrink-0">
                            <div className="flex items-center">
                                <div className="w-12 h-12 flex items-center justify-center rounded-full mr-4 text-white shadow-sm" style={{ backgroundColor: managedInvestment.color || '#ccc' }}>
                                    <i className={`fas ${managedInvestment.type === 'crypto' ? 'fa-bitcoin' : managedInvestment.currency === 'USD' ? 'fa-earth-americas' : 'fa-chart-simple'} text-xl`}></i>
                                </div>
                                <div>
                                    <div className="flex items-center gap-2">
                                        <h3 className="text-white font-bold text-2xl">{managedInvestment.ticker}</h3>
                                        <span className="bg-gray-700 text-gray-300 text-xs px-2 py-0.5 rounded-full">{managedInvestment.type.toUpperCase()}</span>
                                    </div>
                                    <p className="text-gray-400 text-sm">{managedInvestment.name} • {managedInvestment.broker}</p>
                                </div>
                            </div>
                            <button onClick={() => setManagedInvestmentId(null)} className="text-gray-400 hover:text-white">
                                <i className="fas fa-times text-xl"></i>
                            </button>
                        </div>

                        {/* Content Grid */}
                        <div className="flex-1 overflow-y-auto custom-scrollbar">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-0 md:gap-0 h-full">
                                
                                {/* Left: New Transaction Form */}
                                <div className="p-6 bg-gray-50 dark:bg-gray-800/50 border-r border-gray-100 dark:border-gray-700 flex flex-col">
                                    <h4 className="text-lg font-bold text-gray-800 dark:text-white mb-4 flex items-center">
                                        <i className="fas fa-pen-to-square mr-2 text-primary-500"></i>
                                        Novo Lançamento
                                    </h4>
                                    
                                    <form onSubmit={handleTransactionSubmit} className="space-y-4 flex-1 flex flex-col">
                                        {/* Toggle Buy/Sell */}
                                        <div className="flex bg-gray-200 dark:bg-gray-700 p-1 rounded-lg">
                                            <button type="button" onClick={() => setTransactionForm({...transactionForm, type: 'buy'})} className={`flex-1 py-2 rounded-md text-sm font-bold transition-all flex items-center justify-center ${transactionForm.type === 'buy' ? 'bg-green-500 text-white shadow-md' : 'text-gray-500 dark:text-gray-400 hover:bg-gray-300 dark:hover:bg-gray-600'}`}>
                                                <i className="fas fa-plus-circle mr-2"></i> Aporte
                                            </button>
                                            <button type="button" onClick={() => setTransactionForm({...transactionForm, type: 'sell'})} className={`flex-1 py-2 rounded-md text-sm font-bold transition-all flex items-center justify-center ${transactionForm.type === 'sell' ? 'bg-red-500 text-white shadow-md' : 'text-gray-500 dark:text-gray-400 hover:bg-gray-300 dark:hover:bg-gray-600'}`}>
                                                <i className="fas fa-minus-circle mr-2"></i> Retirada
                                            </button>
                                        </div>

                                        <div>
                                            <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">Data da Operação</label>
                                            <input type="date" required value={transactionForm.date} onChange={(e) => setTransactionForm({...transactionForm, date: e.target.value})} className="w-full p-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 focus:ring-2 focus:ring-primary-500 outline-none dark:text-white" />
                                        </div>
                                        
                                         {/* BROKER SELECTION (Transaction Specific) */}
                                        <div>
                                            <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">Corretora</label>
                                            <div className="relative">
                                                <select
                                                    name="transactionBroker"
                                                    value={transactionForm.isCustomBroker ? 'custom' : transactionForm.broker}
                                                    onChange={handleTransactionBrokerSelect}
                                                    className="w-full p-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none appearance-none text-sm"
                                                >
                                                    {availableBrokers.map(broker => (
                                                        <option key={broker} value={broker}>{broker}</option>
                                                    ))}
                                                    <option value="custom" className="font-bold text-primary-600">+ Outra (Adicionar nova)</option>
                                                </select>
                                                <i className="fas fa-chevron-down absolute right-3 top-4 text-gray-400 text-xs pointer-events-none"></i>
                                            </div>
                                            
                                            {transactionForm.isCustomBroker && (
                                                <div className="mt-2 animate-fadeIn">
                                                    <input 
                                                        type="text" 
                                                        value={transactionForm.broker} 
                                                        onChange={(e) => setTransactionForm({...transactionForm, broker: e.target.value})} 
                                                        className="w-full p-3 rounded-lg border border-primary-300 dark:border-primary-700 bg-primary-50 dark:bg-primary-900/20 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 outline-none text-sm" 
                                                        placeholder="Digite o nome da corretora..." 
                                                        autoFocus
                                                    />
                                                </div>
                                            )}
                                        </div>

                                        <div className="grid grid-cols-2 gap-3">
                                            <div>
                                                <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">Quantidade</label>
                                                <input type="number" step="0.000001" required placeholder="0" value={transactionForm.quantity} onChange={(e) => setTransactionForm({...transactionForm, quantity: e.target.value})} className="w-full p-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 focus:ring-2 focus:ring-primary-500 outline-none dark:text-white" />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">Preço Unitário</label>
                                                <input type="number" step="0.01" required placeholder="0.00" value={transactionForm.price} onChange={(e) => setTransactionForm({...transactionForm, price: e.target.value})} className="w-full p-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 focus:ring-2 focus:ring-primary-500 outline-none dark:text-white" />
                                            </div>
                                        </div>
                                        
                                        {/* Calculated Total Display */}
                                        <div>
                                            <label className="block text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mb-1">Total da Operação</label>
                                            <div className="w-full p-3 rounded-lg bg-gray-100 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 text-right font-bold text-gray-800 dark:text-white">
                                                {formatCurrency(simulation?.totalOp || 0, managedInvestment.currency)}
                                            </div>
                                        </div>

                                        {/* Simulation Summary Box */}
                                        {simulation && simulation.totalOp > 0 && (
                                            <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-100 dark:border-blue-800 p-3 text-sm space-y-2 shadow-sm mt-2">
                                                {transactionForm.type === 'buy' ? (
                                                    <>
                                                        <div className="flex justify-between items-center">
                                                            <span className="text-blue-800 dark:text-blue-300 font-medium">Novo PM Estimado:</span>
                                                            <div className="text-right">
                                                                <span className="block font-bold text-blue-700 dark:text-blue-200">{formatCurrency(simulation.newAvgPrice, managedInvestment.currency)}</span>
                                                            </div>
                                                        </div>
                                                        <div className="flex justify-between items-center text-xs text-blue-600 dark:text-blue-400">
                                                            <span>Nova Quantidade:</span>
                                                            <span>{managedInvestment.quantity} <i className="fas fa-arrow-right mx-1"></i> {simulation.newQuantity}</span>
                                                        </div>
                                                    </>
                                                ) : (
                                                    <>
                                                        <div className="flex justify-between items-center">
                                                            <span className="text-blue-800 dark:text-blue-300 font-medium">Lucro/Prejuízo Estimado:</span>
                                                            <span className={`font-bold ${simulation.realizedProfit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                                                {formatCurrency(simulation.realizedProfit, managedInvestment.currency)}
                                                            </span>
                                                        </div>
                                                        <div className="flex justify-between items-center text-xs text-blue-600 dark:text-blue-400">
                                                            <span>Quantidade Restante:</span>
                                                            <span>{simulation.newQuantity}</span>
                                                        </div>
                                                    </>
                                                )}
                                            </div>
                                        )}

                                        <div className="mt-auto pt-4">
                                            <button type="submit" className={`w-full py-3 rounded-lg text-white font-bold shadow-md transition-all flex items-center justify-center ${transactionForm.type === 'buy' ? 'bg-green-600 hover:bg-green-700 shadow-green-500/30' : 'bg-red-600 hover:bg-red-700 shadow-red-500/30'}`}>
                                                <i className={`fas ${transactionForm.type === 'buy' ? 'fa-plus' : 'fa-minus'} mr-2`}></i>
                                                Confirmar {transactionForm.type === 'buy' ? 'Aporte' : 'Retirada'}
                                            </button>
                                        </div>
                                    </form>
                                </div>

                                {/* Right: History & Current Stats */}
                                <div className="flex flex-col h-full">
                                    {/* Quick Stats */}
                                    <div className="p-6 border-b border-gray-100 dark:border-gray-700">
                                        <h4 className="text-sm font-bold text-gray-500 dark:text-gray-400 uppercase mb-3">Posição Atual</h4>
                                        <div className="grid grid-cols-2 gap-4">
                                            <div>
                                                <p className="text-xs text-gray-400">Quantidade Total</p>
                                                <p className="text-xl font-bold text-gray-800 dark:text-white">{managedInvestment.quantity}</p>
                                            </div>
                                            <div className="text-right">
                                                <p className="text-xs text-gray-400">Preço Médio</p>
                                                <p className="text-xl font-bold text-gray-800 dark:text-white">{formatCurrency(managedInvestment.averagePrice, managedInvestment.currency)}</p>
                                            </div>
                                        </div>
                                    </div>

                                    {/* History List */}
                                    <div className="flex-1 overflow-y-auto p-0 custom-scrollbar">
                                        <div className="p-4 bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 sticky top-0 z-10">
                                            <h4 className="text-sm font-bold text-gray-600 dark:text-gray-300">Histórico de Movimentações</h4>
                                        </div>
                                        <table className="w-full text-left">
                                            <thead className="bg-white dark:bg-gray-800 text-xs text-gray-500 uppercase sticky top-[53px]">
                                                <tr>
                                                    <th className="px-6 py-2 font-medium">Data</th>
                                                    <th className="px-6 py-2 font-medium">Tipo</th>
                                                    <th className="px-6 py-2 font-medium text-right">Qtd</th>
                                                    <th className="px-6 py-2 font-medium text-right">Total</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                                                {managedInvestment.transactions?.map(tx => (
                                                    <tr key={tx.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors">
                                                        <td className="px-6 py-3 text-sm text-gray-600 dark:text-gray-300 whitespace-nowrap">
                                                            <div className="flex flex-col">
                                                                <span>{formatDate(tx.date)}</span>
                                                                {tx.broker && tx.broker !== managedInvestment.broker && (
                                                                    <span className="text-[10px] text-gray-400">{tx.broker}</span>
                                                                )}
                                                            </div>
                                                        </td>
                                                        <td className="px-6 py-3">
                                                            <span className={`text-xs font-bold px-2 py-1 rounded-full ${tx.type === 'buy' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'}`}>
                                                                {tx.type === 'buy' ? 'Compra' : 'Venda'}
                                                            </span>
                                                        </td>
                                                        <td className="px-6 py-3 text-sm text-gray-800 dark:text-gray-200 text-right font-mono">
                                                            {tx.quantity}
                                                        </td>
                                                        <td className="px-6 py-3 text-sm text-gray-800 dark:text-gray-200 text-right font-bold">
                                                            {formatCurrency(tx.totalAmount, managedInvestment.currency)}
                                                        </td>
                                                    </tr>
                                                ))}
                                                {(!managedInvestment.transactions || managedInvestment.transactions.length === 0) && (
                                                    <tr>
                                                        <td colSpan={4} className="text-center py-8 text-gray-400 text-sm">
                                                            Nenhuma movimentação registrada.
                                                        </td>
                                                    </tr>
                                                )}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Investments;
