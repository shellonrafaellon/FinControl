
import React, { useState, useMemo, useEffect } from 'react';
import Card from './common/Card';
import { ICONS } from '../constants';
import type { Account, AccountType } from '../types';

const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
};

const BANKS = [
  { id: 'san', name: 'Santander', color: '#ec0000', icon: 'fa-building-columns' },
  { id: 'nu', name: 'Nubank', color: '#820ad1', icon: 'fa-building-columns' },
  { id: 'bb', name: 'Banco do Brasil', color: '#fbf600', textColor: 'black', icon: 'fa-building-columns' },
  { id: 'cx', name: 'Caixa', color: '#195bb6', icon: 'fa-building-columns' },
  { id: 'itau', name: 'Itaú', color: '#ec7000', icon: 'fa-building-columns' },
  { id: 'bra', name: 'Bradesco', color: '#cc092f', icon: 'fa-building-columns' },
  { id: 'int', name: 'Inter', color: '#ff7a00', icon: 'fa-building-columns' },
  { id: 'oth', name: 'Outros', color: '#6b7280', icon: 'fa-wallet' }
];

const ACCOUNT_COLORS = [
    '#820ad1', '#ec0000', '#ec7000', '#fbf600', '#195bb6', '#cc092f', '#ff7a00', 
    '#10b981', '#3b82f6', '#ef4444', '#6366f1', '#8b5cf6', '#ec4899', '#14b8a6',
    '#f97316', '#64748b', '#000000', '#0d9488'
];

interface AccountCardProps {
    account: Account;
    onEdit: (account: Account) => void;
    onDelete: (id: string) => void;
}

const AccountCard: React.FC<AccountCardProps> = ({ account, onEdit, onDelete }) => {
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const isCreditCard = account.type === 'credit_card';
    const balanceColor = isCreditCard ? 'text-red-500' : (account.balance >= 0 ? 'text-green-500' : 'text-red-500');
    const bgColor = account.color || '#3b82f6';

    return (
        <Card className="relative overflow-visible">
            {/* Overlay transparente para fechar o menu */}
            {isMenuOpen && (
                <div className="fixed inset-0 z-10" onClick={() => setIsMenuOpen(false)}></div>
            )}

            <div className="flex justify-between items-start relative">
                <div className="flex items-center">
                    <div 
                        className="w-10 h-10 rounded-full flex items-center justify-center text-white mr-3 shadow-sm"
                        style={{ backgroundColor: bgColor }}
                    >
                        {account.icon}
                    </div>
                    <div>
                        <p className="font-semibold text-lg text-gray-800 dark:text-gray-100">{account.name}</p>
                        <p className="text-sm text-gray-500 dark:text-gray-400">{account.institution} {account.last4 && `• ${account.last4}`}</p>
                    </div>
                </div>
                
                <div className="relative z-20">
                    <button 
                        onClick={() => setIsMenuOpen(!isMenuOpen)}
                        className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                    >
                        <i className="fas fa-ellipsis-vertical"></i>
                    </button>

                    {isMenuOpen && (
                        <div className="absolute right-0 mt-2 w-40 bg-white dark:bg-gray-700 rounded-lg shadow-xl border border-gray-100 dark:border-gray-600 py-1 z-30">
                            <button 
                                onClick={() => { onEdit(account); setIsMenuOpen(false); }}
                                className="w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-600 flex items-center"
                            >
                                <i className="fas fa-pen w-4 mr-2 text-gray-400"></i> Editar
                            </button>
                            <button 
                                onClick={() => { onDelete(account.id); setIsMenuOpen(false); }}
                                className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 flex items-center"
                            >
                                <i className="fas fa-trash w-4 mr-2"></i> Excluir
                            </button>
                        </div>
                    )}
                </div>
            </div>
            <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-700 flex justify-between items-end">
                <div className="flex gap-2">
                    <span className="text-xs text-gray-500 bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded-full">
                        {account.includeInSum ? 'Soma' : 'Não Soma'}
                    </span>
                    {/* Indicador visual se for uma conta importada (fictício neste exemplo) */}
                    {['Nubank', 'Santander', 'Itaú', 'Bradesco'].includes(account.institution) && account.type !== 'wallet' && (
                         <span className="text-xs text-green-600 bg-green-100 dark:bg-green-900/30 px-2 py-1 rounded-full flex items-center">
                            <i className="fas fa-check-circle mr-1"></i> Sync
                        </span>
                    )}
                </div>
                <div className="text-right">
                    <p className="text-xs text-gray-500 mb-1">{isCreditCard ? 'Fatura Atual' : 'Saldo'}</p>
                    <p className={`text-xl font-bold ${balanceColor}`}>{formatCurrency(Math.abs(account.balance))}</p>
                </div>
            </div>
        </Card>
    );
}

interface AccountsProps {
    viewType?: 'banking' | 'credit';
    accounts: Account[];
    setAccounts: React.Dispatch<React.SetStateAction<Account[]>>;
}

const Accounts: React.FC<AccountsProps> = ({ viewType = 'banking', accounts, setAccounts }) => {
    
    // Modal States
    const [isModalOpen, setIsModalOpen] = useState(false);
    // Expanded steps for Open Finance flow
    const [step, setStep] = useState<'list' | 'method' | 'form' | 'login' | 'connecting' | 'success'>(viewType === 'credit' ? 'form' : 'list'); 
    const [editingId, setEditingId] = useState<string | null>(null);
    const [isConnectFlow, setIsConnectFlow] = useState(false); // Tracks if started via "Conectar"
    
    // Connecting Simulation State
    const [connectionStatus, setConnectionStatus] = useState('Autenticando...');
    
    // Form State
    const [tempAccount, setTempAccount] = useState<Partial<Account>>({
        color: '#3b82f6',
        includeInSum: true,
        balance: 0
    });
    
    // Filtered View
    const displayedAccounts = useMemo(() => {
        return accounts.filter(acc => {
            if (viewType === 'credit') return acc.type === 'credit_card';
            return acc.type !== 'credit_card';
        });
    }, [accounts, viewType]);

    // Handlers
    const handleCloseModal = () => {
        setIsModalOpen(false);
        setStep(viewType === 'credit' ? 'form' : 'list');
        setTempAccount({ color: '#3b82f6', includeInSum: true, balance: 0 });
        setEditingId(null);
        setIsConnectFlow(false);
    };

    const handleSelectBank = (bank: typeof BANKS[0]) => {
        setTempAccount(prev => ({
            ...prev,
            institution: bank.name,
            color: bank.color,
            icon: <i className={`fas ${bank.icon}`}></i>
        }));

        if (isConnectFlow) {
            // If clicked "Conectar", skip method selection, go straight to login
            setStep('login');
        } else {
            setStep('method');
        }
    };

    const handleSelectMethod = (method: 'auto' | 'manual') => {
        if (method === 'auto') {
            setStep('login');
        } else {
            setStep('form');
        }
    };

    const handleLoginSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setStep('connecting');
    };

    // Simulation effect for connection
    useEffect(() => {
        if (step === 'connecting') {
            const timers: ReturnType<typeof setTimeout>[] = [];
            
            timers.push(setTimeout(() => setConnectionStatus('Validando credenciais...'), 1500));
            timers.push(setTimeout(() => setConnectionStatus('Buscando contas...'), 3000));
            timers.push(setTimeout(() => setConnectionStatus('Importando transações...'), 4500));
            
            timers.push(setTimeout(() => {
                // Success! Create the account automatically
                const randomBalance = Math.floor(Math.random() * 5000) + 500;
                
                const newAccount: Account = {
                    id: Date.now().toString(),
                    name: `${tempAccount.institution} (Principal)`,
                    institution: tempAccount.institution || 'Banco',
                    type: 'checking',
                    balance: randomBalance,
                    color: tempAccount.color || '#3b82f6',
                    includeInSum: true,
                    icon: tempAccount.icon as React.ReactNode,
                };
                
                setAccounts(prev => [...prev, newAccount]);
                setStep('success');
            }, 6000));

            return () => timers.forEach(clearTimeout);
        }
    }, [step, tempAccount, setAccounts]);

    const handleSave = () => {
        if (!tempAccount.name) {
            alert("Por favor, insira um nome para a conta.");
            return;
        }

        const finalBalance = Number(tempAccount.balance) || 0;
        const isCredit = viewType === 'credit' || tempAccount.type === 'credit_card';
        const adjustedBalance = isCredit ? -Math.abs(finalBalance) : finalBalance;

        let icon = tempAccount.icon;
        if (!icon) {
             // Fallback icons
            switch (tempAccount.type) {
                case 'checking': icon = ICONS.bank; break;
                case 'savings': icon = ICONS.bank; break;
                case 'credit_card': icon = ICONS.creditCard; break;
                case 'wallet': icon = ICONS.accounts; break;
                case 'investment': icon = ICONS.investment; break;
                default: icon = ICONS.accounts;
            }
        }

        if (editingId) {
             setAccounts(prev => prev.map(acc => acc.id === editingId ? {
                ...acc,
                ...tempAccount,
                balance: adjustedBalance,
                icon: icon as React.ReactNode
            } as Account : acc));
        } else {
            const newAccount: Account = {
                id: Date.now().toString(),
                name: tempAccount.name || 'Nova Conta',
                institution: tempAccount.institution || 'Outros',
                type: tempAccount.type || (viewType === 'credit' ? 'credit_card' : 'checking'),
                balance: adjustedBalance,
                color: tempAccount.color || '#3b82f6',
                includeInSum: tempAccount.includeInSum ?? true,
                icon: icon as React.ReactNode,
                last4: tempAccount.last4
            };
            setAccounts(prev => [...prev, newAccount]);
        }
        handleCloseModal();
    };

    const openEdit = (account: Account) => {
        setEditingId(account.id);
        setTempAccount({
            ...account,
            balance: Math.abs(account.balance) // Show positive value in form
        });
        setStep('form');
        setIsModalOpen(true);
        setIsConnectFlow(false);
    };
    
    const openAdd = () => {
        setEditingId(null);
        setTempAccount({
             color: '#3b82f6',
             includeInSum: true,
             balance: 0,
             type: viewType === 'credit' ? 'credit_card' : 'checking'
        });
        setStep(viewType === 'credit' ? 'form' : 'list');
        setIsConnectFlow(false);
        setIsModalOpen(true);
    };

    const openConnect = () => {
        setEditingId(null);
        setTempAccount({
            color: '#3b82f6',
            includeInSum: true,
            balance: 0,
            type: 'checking'
        });
        setStep('list');
        setIsConnectFlow(true); // Flags that we are in the connection flow
        setIsModalOpen(true);
    };

    const handleDelete = (id: string) => {
        if (window.confirm("Tem certeza que deseja excluir?")) {
            setAccounts(prev => prev.filter(a => a.id !== id));
        }
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <h2 className="text-2xl font-bold text-gray-800 dark:text-white">
                    {viewType === 'credit' ? 'Meus Cartões' : 'Minhas Contas'}
                </h2>
                <div className="flex gap-2">
                     {/* Botão Conectar */}
                     {viewType === 'banking' && (
                         <button 
                            onClick={openConnect}
                            className="bg-green-500 text-white px-4 py-2.5 rounded-lg font-semibold hover:bg-green-600 transition-colors shadow-md flex items-center text-sm"
                        >
                            <i className="fas fa-link mr-2"></i> Conectar
                        </button>
                     )}
                    <button 
                        onClick={openAdd}
                        className="bg-primary-600 text-white px-4 py-2.5 rounded-lg font-semibold hover:bg-primary-700 transition-colors shadow-md flex items-center text-sm"
                    >
                        <i className="fas fa-plus mr-2"></i> 
                        {viewType === 'credit' ? 'Adicionar Cartão' : 'Adicionar Conta'}
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {displayedAccounts.map(account => (
                    <AccountCard 
                        key={account.id} 
                        account={account} 
                        onEdit={openEdit}
                        onDelete={handleDelete}
                    />
                ))}
                {displayedAccounts.length === 0 && (
                    <div className="col-span-full py-12 text-center text-gray-400 bg-gray-50 dark:bg-gray-800/50 rounded-xl border-2 border-dashed border-gray-200 dark:border-gray-700">
                        <i className="fas fa-wallet text-4xl mb-3 opacity-50"></i>
                        <p>Nenhuma conta encontrada.</p>
                    </div>
                )}
            </div>

            {/* MAIN MODAL */}
            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={handleCloseModal}></div>
                    <div className={`relative bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full ${step === 'list' ? 'max-w-lg' : 'max-w-md'} overflow-hidden flex flex-col max-h-[90vh] transition-all duration-300`}>
                        {/* ... (Modal content remains same as existing, just uses updated handlers) ... */}
                         <div className="flex items-center p-4 border-b border-gray-100 dark:border-gray-700">
                            {step !== 'list' && !editingId && viewType === 'banking' && step !== 'connecting' && step !== 'success' && (
                                <button 
                                    onClick={() => {
                                        if (step === 'login') setStep(isConnectFlow ? 'list' : 'method');
                                        else if (step === 'method') setStep('list');
                                        else if (step === 'form') setStep('method');
                                    }} 
                                    className="mr-3 text-gray-500 hover:text-primary-500"
                                >
                                    <i className="fas fa-arrow-left"></i>
                                </button>
                            )}
                            <h3 className="text-lg font-bold text-gray-800 dark:text-white flex-1 text-center">
                                {step === 'list' && (isConnectFlow ? 'Conectar conta' : 'Adicionar nova conta')}
                                {step === 'method' && 'Como deseja adicionar?'}
                                {step === 'form' && (editingId ? 'Editar Conta' : 'Nova Conta')}
                                {step === 'login' && 'Autenticação'}
                                {step === 'connecting' && 'Sincronizando'}
                                {step === 'success' && 'Concluído'}
                            </h3>
                            {step !== 'connecting' && step !== 'success' && (
                                <button onClick={handleCloseModal} className="text-gray-400 hover:text-red-500 transition-colors">
                                    <i className="fas fa-times text-lg"></i>
                                </button>
                            )}
                        </div>

                        {/* STEP: LIST (Bank Selection) */}
                        {step === 'list' && (
                            <div className="flex-1 overflow-y-auto p-4">
                                <p className="text-center text-gray-600 dark:text-gray-300 mb-6 text-lg font-medium">
                                    Qual é a instituição financeira da conta que você quer {isConnectFlow ? 'conectar' : 'adicionar'}?
                                </p>
                                <div className="relative mb-4">
                                    <i className="fas fa-search absolute left-4 top-3.5 text-gray-400"></i>
                                    <input 
                                        type="text" 
                                        placeholder="Buscar por nome" 
                                        className="w-full pl-10 pr-4 py-3 rounded-xl bg-gray-100 dark:bg-gray-700 border-none outline-none focus:ring-2 focus:ring-primary-500 transition-all"
                                    />
                                </div>
                                <div className="space-y-2">
                                    {BANKS.map(bank => (
                                        <button 
                                            key={bank.id}
                                            onClick={() => handleSelectBank(bank)}
                                            className="w-full flex items-center justify-between p-4 hover:bg-gray-50 dark:hover:bg-gray-700/50 rounded-xl transition-all group"
                                        >
                                            <div className="flex items-center">
                                                <div className="w-10 h-10 rounded-full flex items-center justify-center text-white mr-4 shadow-sm" style={{backgroundColor: bank.color, color: bank.textColor || 'white'}}>
                                                    <i className={`fas ${bank.icon}`}></i>
                                                </div>
                                                <span className="font-semibold text-gray-700 dark:text-gray-200">{bank.name}</span>
                                            </div>
                                            <i className="fas fa-chevron-right text-gray-300 group-hover:text-primary-500"></i>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* STEP: METHOD SELECTION */}
                        {step === 'method' && (
                            <div className="p-6 space-y-4">
                                <div className="bg-gray-50 dark:bg-gray-700/30 p-4 rounded-xl flex items-center mb-6 border border-gray-100 dark:border-gray-700">
                                    <div className="w-12 h-12 rounded-full flex items-center justify-center text-white mr-4 shadow-sm" style={{backgroundColor: tempAccount.color}}>
                                        {tempAccount.icon}
                                    </div>
                                    <span className="font-bold text-lg text-gray-800 dark:text-white">{tempAccount.institution}</span>
                                </div>

                                <button 
                                    onClick={() => handleSelectMethod('auto')}
                                    className="w-full p-4 border border-gray-200 dark:border-gray-600 rounded-xl flex justify-between items-center hover:border-primary-500 hover:bg-primary-50 dark:hover:bg-primary-900/20 transition-all group text-left"
                                >
                                    <div>
                                        <div className="flex items-center mb-1">
                                            <p className="font-bold text-gray-800 dark:text-white mr-2">Automática</p>
                                            <span className="text-[10px] bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-bold">RECOMENDADO</span>
                                        </div>
                                        <p className="text-sm text-gray-500 leading-relaxed">
                                            Sincronização via Open Finance.<br/>
                                            Suas transações atualizadas automaticamente.
                                        </p>
                                    </div>
                                    <i className="fas fa-chevron-right text-gray-300 group-hover:text-primary-500"></i>
                                </button>

                                <button 
                                    onClick={() => handleSelectMethod('manual')}
                                    className="w-full p-4 border border-gray-200 dark:border-gray-600 rounded-xl flex justify-between items-center hover:border-primary-500 hover:bg-primary-50 dark:hover:bg-primary-900/20 transition-all group text-left"
                                >
                                    <div>
                                        <p className="font-bold text-gray-800 dark:text-white mb-1">Manual</p>
                                        <p className="text-sm text-gray-500 leading-relaxed">
                                            Você cadastra suas transações manualmente.<br/>
                                            Controle total sobre os registros.
                                        </p>
                                    </div>
                                    <i className="fas fa-chevron-right text-gray-300 group-hover:text-primary-500"></i>
                                </button>
                            </div>
                        )}

                        {/* STEP: LOGIN (Simulated) */}
                        {step === 'login' && (
                            <div className="p-6 flex flex-col h-full">
                                <div className="flex justify-center mb-6">
                                     <div className="w-16 h-16 rounded-full flex items-center justify-center text-white text-2xl shadow-md" style={{backgroundColor: tempAccount.color}}>
                                        {tempAccount.icon}
                                    </div>
                                </div>
                                <div className="text-center mb-6">
                                    <p className="text-gray-500 text-sm">Você está se conectando ao</p>
                                    <h3 className="text-xl font-bold text-gray-800 dark:text-white">{tempAccount.institution}</h3>
                                </div>

                                <form onSubmit={handleLoginSubmit} className="space-y-4">
                                    <div>
                                        <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Agência / Conta</label>
                                        <input required type="text" className="w-full p-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 focus:ring-2 focus:ring-primary-500 outline-none" placeholder="1234 / 00000-0" />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Senha de Acesso</label>
                                        <input required type="password" className="w-full p-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 focus:ring-2 focus:ring-primary-500 outline-none" placeholder="••••••••" />
                                    </div>
                                    
                                    <div className="flex items-center justify-center text-xs text-gray-500 mt-4 gap-2">
                                        <i className="fas fa-lock text-green-500"></i>
                                        <span>Ambiente Seguro | Open Finance</span>
                                    </div>

                                    <div className="pt-4">
                                        <button type="submit" className="w-full py-3 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-bold transition-colors shadow-lg">
                                            Continuar
                                        </button>
                                    </div>
                                </form>
                            </div>
                        )}

                        {/* STEP: CONNECTING (Loader) */}
                        {step === 'connecting' && (
                            <div className="p-10 flex flex-col items-center justify-center text-center h-80">
                                <div className="relative w-20 h-20 mb-8">
                                    <div className="absolute top-0 left-0 w-full h-full border-4 border-gray-200 rounded-full"></div>
                                    <div className="absolute top-0 left-0 w-full h-full border-4 border-primary-500 rounded-full border-t-transparent animate-spin"></div>
                                </div>
                                <h4 className="text-xl font-bold text-gray-800 dark:text-white mb-2">{connectionStatus}</h4>
                                <p className="text-gray-500 text-sm">Por favor, aguarde um momento.</p>
                            </div>
                        )}

                        {/* STEP: SUCCESS */}
                        {step === 'success' && (
                            <div className="p-10 flex flex-col items-center justify-center text-center h-80">
                                <div className="w-20 h-20 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center text-green-500 text-4xl mb-6 animate-bounce">
                                    <i className="fas fa-check"></i>
                                </div>
                                <h4 className="text-xl font-bold text-gray-800 dark:text-white mb-2">Conta conectada!</h4>
                                <p className="text-gray-500 text-sm mb-8">Sua conta foi sincronizada com sucesso e suas transações foram importadas.</p>
                                <button onClick={handleCloseModal} className="w-full py-3 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-bold transition-colors shadow-lg">
                                    Concluir
                                </button>
                            </div>
                        )}

                        {/* STEP: FORM (Manual) */}
                        {step === 'form' && (
                            <div className="flex-1 overflow-y-auto custom-scrollbar">
                                <div className="p-6 space-y-6">
                                    {/* AMOUNT INPUT */}
                                    <div>
                                        <label className="block text-center text-sm font-medium text-gray-500 mb-2">Saldo atual</label>
                                        <div className="relative max-w-[200px] mx-auto">
                                            <span className="absolute left-0 top-1/2 -translate-y-1/2 text-2xl font-bold text-primary-600">R$</span>
                                            <input 
                                                type="number" 
                                                step="0.01"
                                                value={tempAccount.balance}
                                                onChange={(e) => setTempAccount({...tempAccount, balance: parseFloat(e.target.value)})}
                                                className="w-full text-center text-4xl font-bold text-primary-600 bg-transparent border-b-2 border-primary-200 focus:border-primary-600 outline-none py-2 px-8"
                                                placeholder="0,00"
                                            />
                                        </div>
                                    </div>

                                    {/* INSTITUTION (Read Only) */}
                                    <div>
                                        <label className="block text-xs font-bold text-gray-400 uppercase mb-1">Instituição Financeira</label>
                                        <div className="flex items-center p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                                            <div className="w-6 h-6 rounded-full flex items-center justify-center text-white text-xs mr-3" style={{backgroundColor: tempAccount.color || '#999'}}>
                                                <i className="fas fa-building-columns"></i>
                                            </div>
                                            <span className="font-medium text-gray-700 dark:text-gray-200">{tempAccount.institution || 'Outros'}</span>
                                        </div>
                                    </div>

                                    {/* DESCRIPTION */}
                                    <div>
                                        <label className="block text-xs font-bold text-gray-400 uppercase mb-1">Descrição da Conta</label>
                                        <div className="relative">
                                            <i className="fas fa-pen absolute left-3 top-3 text-gray-400"></i>
                                            <input 
                                                type="text" 
                                                value={tempAccount.name || ''}
                                                onChange={(e) => setTempAccount({...tempAccount, name: e.target.value})}
                                                className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 focus:ring-2 focus:ring-primary-500 outline-none"
                                                placeholder="Ex: NuConta Principal"
                                            />
                                        </div>
                                    </div>

                                    {/* ACCOUNT TYPE (Filtered) */}
                                    <div>
                                        <label className="block text-xs font-bold text-gray-400 uppercase mb-1">Tipo de Conta</label>
                                        <div className="relative">
                                             <i className="fas fa-list absolute left-3 top-3 text-gray-400"></i>
                                             <select 
                                                value={tempAccount.type}
                                                onChange={(e) => setTempAccount({...tempAccount, type: e.target.value as AccountType})}
                                                className="w-full pl-9 pr-8 py-2.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 focus:ring-2 focus:ring-primary-500 outline-none appearance-none"
                                                disabled={viewType === 'credit'}
                                             >
                                                {viewType === 'banking' ? (
                                                    <>
                                                        <option value="checking">Conta Corrente</option>
                                                        <option value="savings">Poupança</option>
                                                        <option value="wallet">Dinheiro / Carteira</option>
                                                        <option value="investment">Investimentos</option>
                                                        <option value="salary">Conta Salário</option>
                                                        <option value="food_voucher">Vale Refeição/Alimentação</option>
                                                        <option value="other">Outros</option>
                                                    </>
                                                ) : (
                                                    <option value="credit_card">Cartão de Crédito</option>
                                                )}
                                             </select>
                                             <i className="fas fa-chevron-down absolute right-3 top-3.5 text-gray-400 pointer-events-none text-xs"></i>
                                        </div>
                                    </div>
                                    
                                    {/* Last 4 Digits (Credit Only) */}
                                    {(viewType === 'credit' || tempAccount.type === 'credit_card') && (
                                         <div>
                                            <label className="block text-xs font-bold text-gray-400 uppercase mb-1">Últimos 4 dígitos</label>
                                            <div className="relative">
                                                <i className="fas fa-credit-card absolute left-3 top-3 text-gray-400"></i>
                                                <input 
                                                    type="text" 
                                                    maxLength={4}
                                                    value={tempAccount.last4 || ''}
                                                    onChange={(e) => setTempAccount({...tempAccount, last4: e.target.value})}
                                                    className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 focus:ring-2 focus:ring-primary-500 outline-none"
                                                    placeholder="1234"
                                                />
                                            </div>
                                        </div>
                                    )}

                                    {/* COLOR PICKER */}
                                    <div>
                                        <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Cor da Conta</label>
                                        <div className="flex flex-wrap gap-3">
                                            {ACCOUNT_COLORS.map(color => (
                                                <button
                                                    key={color}
                                                    type="button"
                                                    onClick={() => setTempAccount({...tempAccount, color})}
                                                    className={`w-8 h-8 rounded-full transition-transform hover:scale-110 flex items-center justify-center ${tempAccount.color === color ? 'ring-2 ring-offset-2 ring-primary-500 dark:ring-offset-gray-800 scale-110' : ''}`}
                                                    style={{ backgroundColor: color }}
                                                >
                                                    {tempAccount.color === color && <i className="fas fa-check text-white text-xs"></i>}
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    {/* INCLUDE IN SUM */}
                                    <div className="flex items-center justify-between pt-2">
                                        <div className="flex items-center">
                                            <i className="fas fa-calculator text-gray-400 mr-3"></i>
                                            <span className="text-sm font-medium text-gray-700 dark:text-gray-200">Incluir na soma da tela inicial</span>
                                        </div>
                                        <label className="relative inline-flex items-center cursor-pointer">
                                            <input 
                                                type="checkbox" 
                                                checked={tempAccount.includeInSum} 
                                                onChange={(e) => setTempAccount({...tempAccount, includeInSum: e.target.checked})}
                                                className="sr-only peer" 
                                            />
                                            <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 dark:peer-focus:ring-primary-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-primary-600"></div>
                                        </label>
                                    </div>
                                </div>
                                
                                <div className="p-6 pt-0">
                                    <button 
                                        onClick={handleSave}
                                        className="w-full py-3.5 rounded-xl bg-primary-600 text-white font-bold text-lg shadow-lg hover:bg-primary-700 hover:shadow-primary-500/30 transition-all transform hover:-translate-y-0.5"
                                    >
                                        SALVAR
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default Accounts;
