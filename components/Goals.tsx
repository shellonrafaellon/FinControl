
import React, { useState, useMemo } from 'react';
import Card from './common/Card';
import { GOALS } from '../constants';
import type { Goal, Account, GoalDeposit } from '../types';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';

const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
};

// Icon mapping for string identifiers
const GOAL_ICONS: { [key: string]: string } = {
    'plane': 'fa-plane',
    'car': 'fa-car',
    'home': 'fa-home',
    'briefcase': 'fa-briefcase', // Fundo de emergência
    'wrench': 'fa-wrench', // Reforma
    'umbrella': 'fa-umbrella', // Seguros/Emergencia
    'heart-pulse': 'fa-heart-pulse', // Saude
    'credit-card': 'fa-credit-card', // Divida
    'gift': 'fa-gift',
    'star': 'fa-star',
    'piggy-bank': 'fa-piggy-bank',
    'laptop': 'fa-laptop',
    'gamepad': 'fa-gamepad',
    'plus': 'fa-plus'
};

const PRESETS = [
    { name: 'Objetivo personalizado', icon: 'plus', color: '#18181b' }, // Dark gray
    { name: 'Fundo de emergência', icon: 'briefcase', color: '#16a34a' }, // Green
    { name: 'Novo carro', icon: 'car', color: '#9333ea' }, // Purple
    { name: 'Nova casa', icon: 'home', color: '#0891b2' }, // Cyan
    { name: 'Reforma', icon: 'wrench', color: '#ea580c' }, // Orange
    { name: 'Viagem nas férias', icon: 'plane', color: '#dc2626' }, // Red
    { name: 'Gastos médicos', icon: 'heart-pulse', color: '#0ea5e9' }, // Blue
    { name: 'Pagar uma dívida', icon: 'credit-card', color: '#65a30d' }, // Lime
];

const COLORS = ['#0ea5e9', '#9333ea', '#65a30d', '#ea580c', '#dc2626', '#0891b2', '#d946ef', '#84cc16', '#fbbf24', '#ef4444'];

interface GoalsProps {
    accounts: Account[];
    updateAccountBalance: (account: Account) => void;
}

const Goals: React.FC<GoalsProps> = ({ accounts, updateAccountBalance }) => {
    const [goals, setGoals] = useState<Goal[]>(GOALS);
    const [view, setView] = useState<'list' | 'detail'>('list');
    const [selectedGoalId, setSelectedGoalId] = useState<string | null>(null);
    const [activeTab, setActiveTab] = useState<'active' | 'completed'>('active');
    const [isOptionsMenuOpen, setIsOptionsMenuOpen] = useState(false);
    
    // Modals
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [createStep, setCreateStep] = useState<1 | 2>(1);
    const [editingGoalId, setEditingGoalId] = useState<string | null>(null);
    
    const [isDepositModalOpen, setIsDepositModalOpen] = useState(false);

    // New Goal Form State
    const [newGoalData, setNewGoalData] = useState<Partial<Goal>>({
        name: '',
        targetAmount: 0,
        currentAmount: 0,
        deadline: new Date().toISOString().split('T')[0],
        icon: 'star',
        color: '#9333ea',
        description: '',
        status: 'in_progress'
    });

    // Deposit Form State
    const [depositData, setDepositData] = useState({
        amount: '',
        date: new Date().toISOString().split('T')[0],
        accountId: ''
    });

    const selectedGoal = useMemo(() => goals.find(g => g.id === selectedGoalId), [goals, selectedGoalId]);

    // Filter Logic
    const filteredGoals = useMemo(() => {
        if (activeTab === 'active') {
            return goals.filter(g => g.status === 'in_progress' || g.status === 'paused');
        }
        return goals.filter(g => g.status === 'completed');
    }, [goals, activeTab]);

    // Handlers
    const handleGoalClick = (id: string) => {
        setSelectedGoalId(id);
        setView('detail');
        setIsOptionsMenuOpen(false);
    };

    const handleBack = () => {
        setSelectedGoalId(null);
        setView('list');
        setIsOptionsMenuOpen(false);
    };

    const handlePresetSelect = (preset: typeof PRESETS[0]) => {
        setNewGoalData({
            ...newGoalData,
            name: preset.name === 'Objetivo personalizado' ? '' : preset.name,
            icon: preset.icon,
            color: preset.color
        });
        setCreateStep(2);
    };

    const handleSaveGoal = () => {
        if (editingGoalId) {
            // Update existing
            setGoals(prev => prev.map(g => g.id === editingGoalId ? {
                ...g,
                name: newGoalData.name || g.name,
                targetAmount: Number(newGoalData.targetAmount),
                currentAmount: newGoalData.currentAmount !== undefined ? Number(newGoalData.currentAmount) : g.currentAmount, 
                deadline: newGoalData.deadline || g.deadline,
                icon: newGoalData.icon || g.icon,
                color: newGoalData.color || g.color,
                description: newGoalData.description
            } : g));
        } else {
            // Create new
            const newGoal: Goal = {
                id: Date.now().toString(),
                name: newGoalData.name || 'Novo Objetivo',
                targetAmount: Number(newGoalData.targetAmount),
                currentAmount: Number(newGoalData.currentAmount) || 0,
                deadline: newGoalData.deadline || '',
                icon: newGoalData.icon || 'star',
                color: newGoalData.color || '#9333ea',
                description: newGoalData.description,
                status: 'in_progress',
                deposits: []
            };
            setGoals([...goals, newGoal]);
        }

        setIsCreateModalOpen(false);
        setCreateStep(1);
        setEditingGoalId(null);
        // Reset form
        setNewGoalData({
            name: '', targetAmount: 0, currentAmount: 0, deadline: new Date().toISOString().split('T')[0],
            icon: 'star', color: '#9333ea', description: '', status: 'in_progress'
        });
    };

    const handleOpenCreate = () => {
        setEditingGoalId(null);
        setNewGoalData({
            name: '', targetAmount: 0, currentAmount: 0, deadline: new Date().toISOString().split('T')[0],
            icon: 'star', color: '#9333ea', description: '', status: 'in_progress'
        });
        setCreateStep(1);
        setIsCreateModalOpen(true);
    }

    // --- ACTIONS MENU HANDLERS ---

    const handleEdit = () => {
        if (!selectedGoal) return;
        setEditingGoalId(selectedGoal.id);
        setNewGoalData({
            name: selectedGoal.name,
            targetAmount: selectedGoal.targetAmount,
            currentAmount: selectedGoal.currentAmount,
            deadline: selectedGoal.deadline,
            icon: selectedGoal.icon,
            color: selectedGoal.color,
            description: selectedGoal.description,
            status: selectedGoal.status
        });
        setCreateStep(2); // Skip presets
        setIsCreateModalOpen(true);
        setIsOptionsMenuOpen(false);
    };

    const handleTogglePause = () => {
        if (!selectedGoal) return;
        const newStatus = selectedGoal.status === 'paused' ? 'in_progress' : 'paused';
        setGoals(prev => prev.map(g => g.id === selectedGoal.id ? { ...g, status: newStatus } : g));
        setIsOptionsMenuOpen(false);
    };

    const handleMarkCompleted = () => {
         if (!selectedGoal) return;
         setGoals(prev => prev.map(g => g.id === selectedGoal.id ? { ...g, status: 'completed' } : g));
         setIsOptionsMenuOpen(false);
         handleBack(); // Return to list as it will move to completed tab
    };

    const handleDuplicate = () => {
        if (!selectedGoal) return;
        const copy: Goal = {
            ...selectedGoal,
            id: Date.now().toString(),
            name: `${selectedGoal.name} (Cópia)`,
            currentAmount: 0, // Start fresh
            deposits: [], // Start fresh
            status: 'in_progress'
        };
        setGoals(prev => [...prev, copy]);
        alert('Objetivo duplicado com sucesso!');
        setIsOptionsMenuOpen(false);
        handleBack();
    };

    const handleDelete = () => {
        if (!selectedGoal) return;
        if (window.confirm('Tem certeza que deseja apagar este objetivo?')) {
            setGoals(prev => prev.filter(g => g.id !== selectedGoal.id));
            setIsOptionsMenuOpen(false);
            handleBack();
        }
    };

    // --- DEPOSIT HANDLER ---

    const handleDepositSubmit = () => {
        if (!selectedGoal || !depositData.amount || !depositData.accountId) {
            alert("Preencha todos os campos.");
            return;
        }

        const amount = parseFloat(depositData.amount);
        if (amount <= 0) return;

        // 1. Find account
        const account = accounts.find(a => a.id === depositData.accountId);
        if (!account) return;
        
        // 2. Create deposit record
        const newDeposit: GoalDeposit = {
            id: Date.now().toString(),
            date: depositData.date,
            amount: amount,
            accountId: depositData.accountId
        };

        // 3. Update Goal
        const updatedGoal = { 
            ...selectedGoal, 
            currentAmount: selectedGoal.currentAmount + amount,
            deposits: [...(selectedGoal.deposits || []), newDeposit].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
        };
        
        setGoals(prev => prev.map(g => g.id === selectedGoal.id ? updatedGoal : g));

        // 4. Update Account Balance (Debit)
        const updatedAccount = { ...account, balance: account.balance - amount };
        updateAccountBalance(updatedAccount);

        setIsDepositModalOpen(false);
        setDepositData({ amount: '', date: new Date().toISOString().split('T')[0], accountId: '' });
    };

    // --- RENDER LIST VIEW ---
    if (view === 'list') {
        return (
            <div className="space-y-6">
                <div className="flex justify-between items-center">
                    <h2 className="text-2xl font-bold text-gray-800 dark:text-white">Objetivos</h2>
                    <div className="flex gap-4 items-center">
                         <button className="text-purple-600 font-semibold text-sm hover:underline">Ordenar por <i className="fas fa-chevron-down"></i></button>
                         <button 
                            onClick={handleOpenCreate}
                            className="bg-purple-600 text-white px-6 py-2 rounded-full font-bold hover:bg-purple-700 transition-colors shadow-md flex items-center"
                        >
                            <i className="fas fa-plus mr-2"></i> CRIAR NOVO
                        </button>
                    </div>
                </div>

                {/* Tabs */}
                <div className="flex bg-white dark:bg-gray-800 rounded-full p-1 shadow-sm border border-gray-200 dark:border-gray-700 max-w-md">
                    <button 
                        onClick={() => setActiveTab('active')}
                        className={`flex-1 py-2 rounded-full font-semibold text-sm transition-all ${activeTab === 'active' ? 'bg-purple-600 text-white shadow-sm' : 'text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700'}`}
                    >
                        Em Andamento
                    </button>
                    <button 
                        onClick={() => setActiveTab('completed')}
                        className={`flex-1 py-2 rounded-full font-semibold text-sm transition-all ${activeTab === 'completed' ? 'bg-purple-600 text-white shadow-sm' : 'text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700'}`}
                    >
                        Concluídos
                    </button>
                </div>

                {/* Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredGoals.map(goal => {
                        const progress = Math.min((goal.currentAmount / goal.targetAmount) * 100, 100);
                        return (
                            <div 
                                key={goal.id} 
                                onClick={() => handleGoalClick(goal.id)}
                                className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-gray-700 hover:shadow-md transition-all cursor-pointer group relative overflow-hidden"
                            >
                                {goal.status === 'paused' && (
                                    <div className="absolute top-0 right-0 bg-yellow-100 text-yellow-800 text-xs font-bold px-2 py-1 rounded-bl-lg z-10">
                                        PAUSADO
                                    </div>
                                )}
                                <div className="flex justify-between items-center mb-4">
                                    <div className="w-12 h-12 rounded-full flex items-center justify-center text-white text-xl" style={{ backgroundColor: goal.color }}>
                                        <i className={`fas ${GOAL_ICONS[goal.icon] || 'fa-star'}`}></i>
                                    </div>
                                    <i className="fas fa-chevron-right text-gray-300 group-hover:text-purple-600"></i>
                                </div>
                                <h3 className="text-lg font-bold text-gray-800 dark:text-white mb-4">{goal.name}</h3>
                                
                                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2 mb-2">
                                    <div className="h-2 rounded-full transition-all duration-500" style={{ width: `${progress}%`, backgroundColor: goal.color }}></div>
                                </div>
                                <div className="flex justify-between text-xs font-semibold text-gray-500 dark:text-gray-400 mb-4">
                                    <span>{formatCurrency(goal.currentAmount)} guardados</span>
                                    <span>{progress.toFixed(2)}%</span>
                                </div>

                                <div className="flex justify-between items-center pt-4 border-t border-gray-100 dark:border-gray-700">
                                    <div className="flex items-center text-gray-600 dark:text-gray-300 font-bold">
                                        <i className="fas fa-trophy mr-2"></i> {formatCurrency(goal.targetAmount)}
                                    </div>
                                    <div className="text-gray-400 text-xs flex items-center">
                                        <i className="far fa-calendar mr-1"></i> {new Date(goal.deadline).toLocaleDateString()}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                    {filteredGoals.length === 0 && (
                         <div className="col-span-full flex flex-col items-center justify-center py-16 bg-gray-50 dark:bg-gray-800/50 rounded-2xl border-2 border-dashed border-gray-200 dark:border-gray-700 text-gray-400">
                             <div className="w-16 h-16 bg-gray-200 dark:bg-gray-700 rounded-full flex items-center justify-center mb-4 text-2xl">
                                <i className="fas fa-trophy opacity-50"></i>
                             </div>
                             <p>Nenhum objetivo {activeTab === 'active' ? 'em andamento' : 'concluído'}.</p>
                         </div>
                    )}
                </div>

                {/* CREATE/EDIT MODAL */}
                {isCreateModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                        <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setIsCreateModalOpen(false)}></div>
                        <div className="relative bg-white dark:bg-gray-800 rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
                            <div className="p-6 pb-2 flex justify-between items-center">
                                <h3 className="text-2xl font-bold text-gray-800 dark:text-white">
                                    {editingGoalId ? 'Editar objetivo' : 'Criar objetivo'}
                                </h3>
                                <button onClick={() => setIsCreateModalOpen(false)} className="text-gray-400 hover:text-gray-600"><i className="fas fa-times text-xl"></i></button>
                            </div>

                            <div className="p-6 pt-2 overflow-y-auto custom-scrollbar">
                                {createStep === 1 ? (
                                    <div className="space-y-4">
                                        {PRESETS.map((preset, index) => (
                                            <button 
                                                key={index}
                                                onClick={() => handlePresetSelect(preset)}
                                                className="w-full flex items-center p-4 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors group"
                                            >
                                                <div className="w-10 h-10 rounded-full flex items-center justify-center text-white mr-4 shadow-sm" style={{ backgroundColor: preset.color }}>
                                                    <i className={`fas ${GOAL_ICONS[preset.icon]}`}></i>
                                                </div>
                                                <span className="font-bold text-gray-700 dark:text-gray-200 text-lg">{preset.name}</span>
                                            </button>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="space-y-6 animate-slide-up">
                                        <div>
                                            <label className="block text-xs text-gray-500 mb-1">Valor do objetivo</label>
                                            <div className="flex items-center border-b-2 border-gray-200 dark:border-gray-600 pb-2 focus-within:border-purple-600 transition-colors">
                                                <i className="fas fa-trophy text-gray-400 mr-3"></i>
                                                <span className="text-xl font-bold text-purple-600 mr-1">R$</span>
                                                <input 
                                                    type="number" 
                                                    value={newGoalData.targetAmount || ''}
                                                    onChange={(e) => setNewGoalData({...newGoalData, targetAmount: parseFloat(e.target.value)})}
                                                    placeholder="0,00" 
                                                    className="w-full bg-transparent outline-none text-2xl font-bold text-purple-600 placeholder-purple-300"
                                                    autoFocus
                                                />
                                            </div>
                                        </div>

                                        <div>
                                            <label className="block text-xs text-gray-500 mb-1">
                                                {editingGoalId ? 'Saldo atual' : 'Valor inicial do objetivo'}
                                            </label>
                                            <div className="flex items-center border-b-2 border-gray-200 dark:border-gray-600 pb-2 focus-within:border-purple-600 transition-colors">
                                                <i className="fas fa-plus text-gray-400 mr-3"></i>
                                                <span className="text-xl font-bold text-purple-600 mr-1">R$</span>
                                                <input 
                                                    type="number" 
                                                    value={newGoalData.currentAmount || ''}
                                                    onChange={(e) => setNewGoalData({...newGoalData, currentAmount: parseFloat(e.target.value)})}
                                                    placeholder="0,00" 
                                                    className="w-full bg-transparent outline-none text-2xl font-bold text-purple-600 placeholder-purple-300"
                                                />
                                            </div>
                                        </div>

                                        <div>
                                            <label className="block text-xs text-gray-500 mb-1">Nome do objetivo</label>
                                            <div className="flex items-center border-b border-gray-300 dark:border-gray-600 pb-2">
                                                <i className="far fa-bookmark text-gray-400 mr-3"></i>
                                                <input 
                                                    type="text" 
                                                    value={newGoalData.name}
                                                    onChange={(e) => setNewGoalData({...newGoalData, name: e.target.value})}
                                                    placeholder="Ex: Viagem" 
                                                    className="w-full bg-transparent outline-none text-gray-800 dark:text-white"
                                                />
                                            </div>
                                        </div>

                                        <div>
                                            <label className="block text-xs text-gray-500 mb-1">Data</label>
                                            <div className="flex items-center border-b border-gray-300 dark:border-gray-600 pb-2">
                                                <i className="far fa-calendar text-gray-400 mr-3"></i>
                                                <input 
                                                    type="date" 
                                                    value={newGoalData.deadline}
                                                    onChange={(e) => setNewGoalData({...newGoalData, deadline: e.target.value})}
                                                    className="w-full bg-transparent outline-none text-gray-800 dark:text-white"
                                                />
                                            </div>
                                        </div>

                                        <div>
                                            <label className="block text-xs text-gray-500 mb-2">Cor</label>
                                            <div className="flex gap-3 overflow-x-auto pb-2 custom-scrollbar">
                                                {COLORS.map(c => (
                                                    <button 
                                                        key={c} 
                                                        onClick={() => setNewGoalData({...newGoalData, color: c})}
                                                        className={`w-8 h-8 rounded-full shrink-0 transition-transform hover:scale-110 flex items-center justify-center ${newGoalData.color === c ? 'ring-2 ring-offset-2 ring-purple-500 dark:ring-offset-gray-800 scale-110' : ''}`}
                                                        style={{ backgroundColor: c }}
                                                    >
                                                        {newGoalData.color === c && <i className="fas fa-check text-white text-xs"></i>}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>

                                        <div>
                                            <label className="block text-xs text-gray-500 mb-2">Ícone</label>
                                            <div className="flex gap-3 overflow-x-auto pb-2 custom-scrollbar">
                                                {Object.keys(GOAL_ICONS).map(iconKey => (
                                                    <button 
                                                        key={iconKey} 
                                                        onClick={() => setNewGoalData({...newGoalData, icon: iconKey})}
                                                        className={`w-10 h-10 rounded-full shrink-0 bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-600 flex items-center justify-center transition-all ${newGoalData.icon === iconKey ? 'bg-purple-100 text-purple-600 ring-2 ring-purple-500' : ''}`}
                                                    >
                                                        <i className={`fas ${GOAL_ICONS[iconKey]}`}></i>
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                        
                                        <div>
                                            <label className="block text-xs text-gray-500 mb-1">Descrição</label>
                                            <div className="flex items-center border-b border-gray-300 dark:border-gray-600 pb-2">
                                                <i className="far fa-file-alt text-gray-400 mr-3"></i>
                                                <input 
                                                    type="text" 
                                                    value={newGoalData.description || ''}
                                                    onChange={(e) => setNewGoalData({...newGoalData, description: e.target.value})}
                                                    placeholder="Descrição do objetivo" 
                                                    className="w-full bg-transparent outline-none text-gray-800 dark:text-white"
                                                />
                                            </div>
                                        </div>

                                        <button 
                                            onClick={handleSaveGoal}
                                            className="w-full py-3.5 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-full shadow-lg transition-all transform hover:-translate-y-1"
                                        >
                                            {editingGoalId ? 'SALVAR ALTERAÇÕES' : 'CRIAR OBJETIVO'}
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        );
    }

    // --- RENDER DETAIL VIEW ---
    if (view === 'detail' && selectedGoal) {
        const progress = Math.min((selectedGoal.currentAmount / selectedGoal.targetAmount) * 100, 100);
        
        // Pie Data for Donut
        const pieData = [
            { name: 'Saved', value: selectedGoal.currentAmount, color: selectedGoal.color },
            { name: 'Remaining', value: Math.max(0, selectedGoal.targetAmount - selectedGoal.currentAmount), color: '#e5e7eb' } // Gray 200
        ];

        return (
            <div className="space-y-6 animate-fadeIn">
                {/* Header */}
                <div className="flex justify-between items-center">
                    <button onClick={handleBack} className="text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-white flex items-center text-lg font-bold">
                        <i className="fas fa-arrow-left mr-3"></i> {selectedGoal.name}
                    </button>
                    
                    <div className="relative">
                        <button 
                            onClick={() => setIsOptionsMenuOpen(!isOptionsMenuOpen)}
                            className="text-purple-600 font-semibold text-sm hover:bg-purple-50 dark:hover:bg-gray-700 px-3 py-1 rounded-lg transition-colors flex items-center"
                        >
                            Opções <i className={`fas fa-chevron-down ml-1 transition-transform duration-200 ${isOptionsMenuOpen ? 'rotate-180' : ''}`}></i>
                        </button>
                        
                        {/* Overlay transparente para fechar ao clicar fora */}
                        {isOptionsMenuOpen && (
                            <div className="fixed inset-0 z-10 cursor-default" onClick={() => setIsOptionsMenuOpen(false)}></div>
                        )}

                        {/* Dropdown Menu */}
                        {isOptionsMenuOpen && (
                            <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-gray-800 rounded-xl shadow-xl border border-gray-100 dark:border-gray-700 z-20 py-2 animate-fade-in-down">
                                <button onClick={handleEdit} className="w-full text-left px-4 py-2.5 text-sm hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 flex items-center">
                                    <i className="fas fa-pen w-5 opacity-60 mr-2"></i> Editar
                                </button>
                                <button onClick={handleTogglePause} className="w-full text-left px-4 py-2.5 text-sm hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 flex items-center">
                                    <i className={`fas ${selectedGoal.status === 'paused' ? 'fa-play' : 'fa-pause'} w-5 opacity-60 mr-2`}></i> 
                                    {selectedGoal.status === 'paused' ? 'Retomar' : 'Pausar'}
                                </button>
                                <button onClick={handleMarkCompleted} className="w-full text-left px-4 py-2.5 text-sm hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 flex items-center">
                                    <i className="fas fa-check-circle w-5 opacity-60 mr-2"></i> Marcar como concluído
                                </button>
                                <button onClick={handleDuplicate} className="w-full text-left px-4 py-2.5 text-sm hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 flex items-center">
                                    <i className="fas fa-copy w-5 opacity-60 mr-2"></i> Duplicar
                                </button>
                                <div className="border-t border-gray-100 dark:border-gray-700 my-1"></div>
                                <button onClick={handleDelete} className="w-full text-left px-4 py-2.5 text-sm hover:bg-red-50 dark:hover:bg-red-900/20 text-red-600 flex items-center">
                                    <i className="fas fa-trash w-5 opacity-60 mr-2"></i> Apagar
                                </button>
                            </div>
                        )}
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Left: Summary & Chart */}
                    <Card className="flex flex-col items-center justify-center p-8 min-h-[400px] relative">
                         {selectedGoal.status === 'paused' && (
                            <div className="absolute top-4 right-4 bg-yellow-100 text-yellow-800 px-3 py-1 rounded-full text-xs font-bold flex items-center">
                                <i className="fas fa-pause mr-1"></i> PAUSADO
                            </div>
                        )}
                        {selectedGoal.status === 'completed' && (
                            <div className="absolute top-4 right-4 bg-green-100 text-green-800 px-3 py-1 rounded-full text-xs font-bold flex items-center">
                                <i className="fas fa-check mr-1"></i> CONCLUÍDO
                            </div>
                        )}

                        <div className="text-center mb-2">
                            <h3 className="text-xl font-bold text-gray-800 dark:text-white">{selectedGoal.name}</h3>
                            <div className="flex items-center justify-center gap-4 text-gray-500 mt-1">
                                <span className="flex items-center"><i className="fas fa-trophy mr-1"></i> {formatCurrency(selectedGoal.targetAmount)}</span>
                                <span className="flex items-center"><i className="far fa-calendar mr-1"></i> {new Date(selectedGoal.deadline).toLocaleDateString()}</span>
                            </div>
                        </div>

                        {/* Donut Chart */}
                        <div className="relative w-64 h-64 my-6">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie
                                        data={pieData}
                                        cx="50%"
                                        cy="50%"
                                        innerRadius={80}
                                        outerRadius={100}
                                        startAngle={90}
                                        endAngle={-270}
                                        dataKey="value"
                                        stroke="none"
                                        cornerRadius={10}
                                    >
                                        {pieData.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={entry.color} />
                                        ))}
                                    </Pie>
                                </PieChart>
                            </ResponsiveContainer>
                            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                                <span className="text-4xl font-bold text-gray-700 dark:text-gray-200">{progress.toFixed(0)}%</span>
                            </div>
                        </div>

                        <div className="flex items-start gap-3 text-sm text-gray-600 dark:text-gray-300 max-w-sm">
                            <div className="w-10 h-10 rounded-lg bg-purple-100 text-purple-600 flex items-center justify-center shrink-0 text-xl">
                                <i className="fas fa-chess-board"></i>
                            </div>
                            <p>Para atingir seu objetivo a tempo, você precisa poupar a cada semana <span className="font-bold text-gray-900 dark:text-white">R$ 200,00</span> (Estimado)</p>
                        </div>
                    </Card>

                    {/* Right: Deposits List */}
                    <Card className="flex flex-col h-full min-h-[400px]">
                        <div className="flex justify-between items-center mb-6">
                            <h3 className="text-lg font-bold text-gray-800 dark:text-white">Depósitos</h3>
                            {selectedGoal.status === 'in_progress' && (
                                <button 
                                    onClick={() => setIsDepositModalOpen(true)}
                                    className="w-8 h-8 rounded-full bg-green-500 text-white hover:bg-green-600 shadow-md flex items-center justify-center transition-all"
                                >
                                    <i className="fas fa-plus"></i>
                                </button>
                            )}
                        </div>

                        <div className="flex-1 overflow-y-auto custom-scrollbar space-y-4">
                            {selectedGoal.deposits && selectedGoal.deposits.length > 0 ? (
                                selectedGoal.deposits.map(deposit => (
                                    <div key={deposit.id} className="flex justify-between items-center p-3 hover:bg-gray-50 dark:hover:bg-gray-700/50 rounded-lg transition-colors group">
                                        <span className="text-gray-500 dark:text-gray-400 text-sm">{new Date(deposit.date).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
                                        <div className="flex items-center gap-4">
                                            <span className="font-bold text-green-600 dark:text-green-400">{formatCurrency(deposit.amount)}</span>
                                            {/* Edit/Delete deposit could be implemented here similarly */}
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <div className="text-center py-10 text-gray-400">
                                    <p>Nenhum depósito realizado ainda.</p>
                                </div>
                            )}
                        </div>
                    </Card>
                </div>

                {/* ADD DEPOSIT MODAL */}
                {isDepositModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                        <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setIsDepositModalOpen(false)}></div>
                        <div className="relative bg-white dark:bg-gray-800 rounded-3xl shadow-2xl w-full max-w-md p-8 animate-bounce-in">
                            <div className="flex justify-between items-start mb-6">
                                <h3 className="text-2xl font-bold text-gray-800 dark:text-white">Adicionar depósito</h3>
                                <button onClick={() => setIsDepositModalOpen(false)} className="text-gray-400 hover:text-gray-600"><i className="fas fa-times text-lg"></i></button>
                            </div>

                            <div className="space-y-6">
                                <div>
                                    <label className="block text-xs text-gray-500 font-bold mb-2 uppercase">Valor</label>
                                    <div className="relative">
                                        <span className="absolute left-0 top-1/2 -translate-y-1/2 text-purple-600 font-bold text-xl">R$</span>
                                        <input 
                                            type="number" 
                                            value={depositData.amount}
                                            onChange={(e) => setDepositData({...depositData, amount: e.target.value})}
                                            className="w-full pl-8 py-2 text-3xl font-bold text-purple-600 border-b-2 border-purple-200 focus:border-purple-600 outline-none bg-transparent transition-colors"
                                            placeholder="0,00"
                                            autoFocus
                                        />
                                    </div>
                                </div>
                                
                                <div>
                                     <label className="block text-xs text-gray-500 font-bold mb-2 uppercase">Data</label>
                                     <input 
                                        type="date" 
                                        value={depositData.date}
                                        onChange={(e) => setDepositData({...depositData, date: e.target.value})}
                                        className="w-full p-3 bg-gray-100 dark:bg-gray-700 rounded-xl outline-none text-gray-800 dark:text-white"
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs text-gray-500 font-bold mb-2 uppercase">Debitar da Conta</label>
                                    <div className="relative">
                                        <select 
                                            value={depositData.accountId}
                                            onChange={(e) => setDepositData({...depositData, accountId: e.target.value})}
                                            className="w-full p-3 bg-gray-100 dark:bg-gray-700 rounded-xl outline-none appearance-none text-gray-800 dark:text-white"
                                        >
                                            <option value="">Selecione uma conta...</option>
                                            {accounts.map(acc => (
                                                <option key={acc.id} value={acc.id}>{acc.name} ({formatCurrency(acc.balance)})</option>
                                            ))}
                                        </select>
                                        <i className="fas fa-chevron-down absolute right-4 top-4 text-gray-400 pointer-events-none"></i>
                                    </div>
                                    <p className="text-xs text-gray-400 mt-2">O valor será descontado do saldo desta conta.</p>
                                </div>

                                <div className="flex justify-between items-center pt-4">
                                    <button onClick={() => setIsDepositModalOpen(false)} className="text-purple-600 font-bold text-sm hover:underline px-4">CANCELAR</button>
                                    <button 
                                        onClick={handleDepositSubmit}
                                        className="bg-gray-200 dark:bg-gray-700 text-gray-400 font-bold px-8 py-3 rounded-full hover:bg-purple-600 hover:text-white hover:shadow-lg transition-all"
                                    >
                                        SALVAR
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        );
    }

    return null;
};

export default Goals;
