
import React, { useState } from 'react';
import type { DashboardConfig } from '../types';

interface SettingsProps {
    dashboardConfig: DashboardConfig;
    setDashboardConfig: (config: DashboardConfig) => void;
    theme: 'light' | 'dark';
    toggleTheme: () => void;
}

const ToggleSwitch = ({ checked, onChange }: { checked: boolean; onChange: (val: boolean) => void }) => (
    <label className="relative inline-flex items-center cursor-pointer">
        <input 
            type="checkbox" 
            checked={checked} 
            onChange={(e) => onChange(e.target.checked)}
            className="sr-only peer" 
        />
        <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-purple-300 dark:peer-focus:ring-purple-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-purple-600"></div>
    </label>
);

const CheckboxItem = ({ label, checked, onChange }: { label: string; checked: boolean; onChange: () => void }) => (
    <div 
        onClick={onChange}
        className={`flex items-center p-4 rounded-xl border cursor-pointer transition-all ${checked ? 'bg-gray-50 dark:bg-gray-700/50 border-purple-200 dark:border-purple-900' : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 hover:border-purple-200 dark:hover:border-gray-600'}`}
    >
        <div className={`w-5 h-5 rounded border flex items-center justify-center mr-3 transition-colors ${checked ? 'bg-purple-600 border-purple-600 text-white' : 'border-gray-300 dark:border-gray-600'}`}>
            {checked && <i className="fas fa-check text-xs"></i>}
        </div>
        <span className="text-gray-700 dark:text-gray-200 font-medium">{label}</span>
    </div>
);

const Settings: React.FC<SettingsProps> = ({ dashboardConfig, setDashboardConfig, theme, toggleTheme }) => {
    const [activeTab, setActiveTab] = useState<'preferences' | 'notifications' | 'dashboard' | 'security'>('preferences');
    
    // --- LOCAL STATES ---
    const [language, setLanguage] = useState('pt-BR');
    const [currency, setCurrency] = useState('BRL');
    
    const [notifSettings, setNotifSettings] = useState({
        email: true,
        news: true,
        premium: true,
        alerts: true,
        partners: true
    });

    // Handlers
    const toggleNotif = (key: keyof typeof notifSettings) => {
        setNotifSettings(prev => ({ ...prev, [key]: !prev[key] }));
    };

    const toggleDashboardItem = (key: keyof DashboardConfig) => {
        setDashboardConfig({ ...dashboardConfig, [key]: !dashboardConfig[key] });
    };

    return (
        <div className="space-y-6 animate-fadeIn">
            {/* Header & Tabs */}
            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
                <h2 className="text-3xl font-bold text-gray-900 dark:text-white">Configurações</h2>
                
                <div className="bg-white dark:bg-gray-800 rounded-full p-1 shadow-sm border border-gray-200 dark:border-gray-700 flex overflow-x-auto max-w-full custom-scrollbar self-center lg:self-auto">
                    {[
                        { id: 'preferences', label: 'Preferências' },
                        { id: 'notifications', label: 'Alertas e notificações' },
                        { id: 'dashboard', label: 'Dashboard' },
                        { id: 'security', label: 'Segurança' }
                    ].map(tab => (
                        <button 
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id as any)}
                            className={`px-6 py-2 rounded-full text-sm font-semibold transition-all whitespace-nowrap ${activeTab === tab.id ? 'bg-purple-600 text-white shadow-md' : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'}`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* --- CONTENT AREA --- */}
            <div className="bg-white dark:bg-gray-800 rounded-3xl shadow-sm border border-gray-200 dark:border-gray-700 min-h-[500px]">
                
                {/* TAB: PREFERÊNCIAS */}
                {activeTab === 'preferences' && (
                    <div className="p-8 space-y-8 animate-fadeIn">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                            <div>
                                <label className="block text-sm text-gray-500 mb-2">Idioma</label>
                                <div className="relative">
                                    <select 
                                        value={language}
                                        onChange={(e) => setLanguage(e.target.value)}
                                        className="w-full pb-2 border-b border-gray-300 dark:border-gray-600 bg-transparent text-lg font-bold text-gray-800 dark:text-white outline-none focus:border-purple-600 transition-colors appearance-none cursor-pointer"
                                    >
                                        <option value="pt-BR">Português Brasil</option>
                                        <option value="en-US">English (US)</option>
                                        <option value="es">Español</option>
                                    </select>
                                    <i className="fas fa-chevron-down absolute right-0 top-1 text-gray-400 pointer-events-none"></i>
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm text-gray-500 mb-2">Moeda</label>
                                <div className="relative">
                                    <select 
                                        value={currency}
                                        onChange={(e) => setCurrency(e.target.value)}
                                        className="w-full pb-2 border-b border-gray-300 dark:border-gray-600 bg-transparent text-lg font-bold text-gray-800 dark:text-white outline-none focus:border-purple-600 transition-colors appearance-none cursor-pointer"
                                    >
                                        <option value="BRL">Brazil (BRL)</option>
                                        <option value="USD">USA (USD)</option>
                                        <option value="EUR">Euro (EUR)</option>
                                    </select>
                                    <i className="fas fa-chevron-down absolute right-0 top-1 text-gray-400 pointer-events-none"></i>
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm text-gray-500 mb-2">Aparência</label>
                                <div className="relative">
                                    <select 
                                        value={theme}
                                        onChange={(e) => {
                                            if (e.target.value !== theme) toggleTheme();
                                        }}
                                        className="w-full pb-2 border-b border-gray-300 dark:border-gray-600 bg-transparent text-lg font-bold text-gray-800 dark:text-white outline-none focus:border-purple-600 transition-colors appearance-none cursor-pointer"
                                    >
                                        <option value="light">Modo claro</option>
                                        <option value="dark">Modo escuro</option>
                                    </select>
                                    <i className="fas fa-chevron-down absolute right-0 top-1 text-gray-400 pointer-events-none"></i>
                                </div>
                            </div>
                        </div>

                        <div className="pt-10 flex justify-end">
                            <button className="bg-purple-600 hover:bg-purple-700 text-white font-bold py-3 px-8 rounded-full shadow-lg transition-all">
                                SALVAR ALTERAÇÕES
                            </button>
                        </div>
                    </div>
                )}

                {/* TAB: ALERTAS E NOTIFICAÇÕES */}
                {activeTab === 'notifications' && (
                    <div className="p-8 animate-fadeIn">
                        <div className="space-y-8">
                            {/* Section Email */}
                            <div>
                                <h4 className="text-lg font-bold text-gray-800 dark:text-white mb-4">Email</h4>
                                <div className="flex items-center justify-between py-2">
                                    <span className="text-lg font-medium text-gray-800 dark:text-gray-200">Receber notificações</span>
                                    <ToggleSwitch checked={notifSettings.email} onChange={() => toggleNotif('email')} />
                                </div>
                            </div>

                            <div className="border-t border-gray-100 dark:border-gray-700"></div>

                            {/* Grid of Settings */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-8">
                                <div className="flex items-start justify-between">
                                    <div className="pr-4">
                                        <p className="text-lg font-medium text-gray-800 dark:text-gray-200 mb-1">Novidades do Mobills</p>
                                        <p className="text-sm text-gray-500">Novas funcionalidades e as melhores dicas para transformar sua vida financeira para melhor.</p>
                                    </div>
                                    <ToggleSwitch checked={notifSettings.news} onChange={() => toggleNotif('news')} />
                                </div>

                                <div className="flex items-start justify-between">
                                    <div className="pr-4">
                                        <p className="text-lg font-medium text-gray-800 dark:text-gray-200 mb-1">Informações sobre o Premium</p>
                                        <p className="text-sm text-gray-500">Confirmação de pagamento, ativação do Premium, promoções e novidades dos planos.</p>
                                    </div>
                                    <ToggleSwitch checked={notifSettings.premium} onChange={() => toggleNotif('premium')} />
                                </div>

                                <div className="flex items-start justify-between">
                                    <div className="pr-4">
                                        <p className="text-lg font-medium text-gray-800 dark:text-gray-200 mb-1">Alertas financeiros</p>
                                        <p className="text-sm text-gray-500">Lembretes sobre datas de vencimento, gastos, transferências, pagamentos, desempenho, planejamento mensal e objetivos.</p>
                                    </div>
                                    <ToggleSwitch checked={notifSettings.alerts} onChange={() => toggleNotif('alerts')} />
                                </div>

                                <div className="flex items-start justify-between">
                                    <div className="pr-4">
                                        <p className="text-lg font-medium text-gray-800 dark:text-gray-200 mb-1">Parcerias Mobills</p>
                                        <p className="text-sm text-gray-500">Cupons, produtos financeiros, clube de benefício, condições especiais e conteúdos.</p>
                                    </div>
                                    <ToggleSwitch checked={notifSettings.partners} onChange={() => toggleNotif('partners')} />
                                </div>
                            </div>
                        </div>
                        
                        <div className="pt-12 flex justify-end">
                             <button className="bg-gray-200 dark:bg-gray-700 text-gray-400 font-bold py-3 px-8 rounded-full cursor-not-allowed">
                                SALVAR ALTERAÇÕES
                            </button>
                        </div>
                    </div>
                )}

                {/* TAB: DASHBOARD */}
                {activeTab === 'dashboard' && (
                    <div className="p-8 animate-fadeIn">
                        <h4 className="text-lg font-bold text-gray-800 dark:text-white mb-8">Quais cards você deseja que apareça no dashboard?</h4>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-4">
                            {/* Left Column */}
                            <div className="space-y-4">
                                <p className="text-sm text-gray-500 mb-4 text-center font-bold uppercase tracking-wider">Cards da esquerda</p>
                                <CheckboxItem 
                                    label="Mostrar cards de resumo (Topo)" 
                                    checked={dashboardConfig.summaryCards} 
                                    onChange={() => toggleDashboardItem('summaryCards')} 
                                />
                                <CheckboxItem 
                                    label="Mostrar gráfico de despesas por categoria?" 
                                    checked={dashboardConfig.expensesByCategory} 
                                    onChange={() => toggleDashboardItem('expensesByCategory')} 
                                />
                                <CheckboxItem 
                                    label="Mostrar gráfico de frequência de gastos?" 
                                    checked={dashboardConfig.expenseFrequency} 
                                    onChange={() => toggleDashboardItem('expenseFrequency')} 
                                />
                                <CheckboxItem 
                                    label="Mostrar gráfico do balanço mensal?" 
                                    checked={dashboardConfig.monthlyBalanceChart} 
                                    onChange={() => toggleDashboardItem('monthlyBalanceChart')} 
                                />
                                <CheckboxItem 
                                    label="Mostrar transações pendentes?" 
                                    checked={dashboardConfig.pendingTransactions} 
                                    onChange={() => toggleDashboardItem('pendingTransactions')} 
                                />
                                <CheckboxItem 
                                    label="Mostrar resumo do orçamento do mês atual?" 
                                    checked={dashboardConfig.budgetSummary} 
                                    onChange={() => toggleDashboardItem('budgetSummary')} 
                                />
                            </div>

                            {/* Right Column */}
                            <div className="space-y-4">
                                <p className="text-sm text-gray-500 mb-4 text-center font-bold uppercase tracking-wider">Cards da direita</p>
                                <CheckboxItem 
                                    label="Mostrar gráfico de receitas por categoria?" 
                                    checked={dashboardConfig.incomeByCategory} 
                                    onChange={() => toggleDashboardItem('incomeByCategory')} 
                                />
                                <CheckboxItem 
                                    label="Mostrar informações de cartão de crédito?" 
                                    checked={dashboardConfig.creditCardInfo} 
                                    onChange={() => toggleDashboardItem('creditCardInfo')} 
                                />
                                <CheckboxItem 
                                    label="Mostrar seus objetivos?" 
                                    checked={dashboardConfig.goals} 
                                    onChange={() => toggleDashboardItem('goals')} 
                                />
                            </div>
                        </div>

                        <div className="pt-8 flex justify-end">
                            <button className="bg-purple-600 hover:bg-purple-700 text-white font-bold py-3 px-8 rounded-full shadow-lg transition-all">
                                SALVAR
                            </button>
                        </div>
                    </div>
                )}

                {/* TAB: SEGURANÇA */}
                {activeTab === 'security' && (
                    <div className="p-8 animate-fadeIn space-y-8">
                        <h4 className="text-xl font-bold text-gray-600 dark:text-gray-300">Informações da conta</h4>

                        {/* Email Card */}
                        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-8 shadow-sm">
                            <h5 className="text-lg font-bold text-gray-800 dark:text-white mb-4">Mudar meu e-mail</h5>
                            <p className="text-gray-600 dark:text-gray-400 mb-6">
                                Após solicitar a mudança, enviaremos uma confirmação para o novo e-mail cadastrado. Até a confirmação, sua conta continuará vinculada ao seu e-mail atual.
                            </p>
                            <button className="bg-purple-600 hover:bg-purple-700 text-white font-bold py-3 px-8 rounded-full shadow-lg transition-all">
                                MUDAR E-MAIL
                            </button>
                        </div>

                        {/* Password Card */}
                        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-8 shadow-sm">
                            <h5 className="text-lg font-bold text-gray-800 dark:text-white mb-4">Mudar minha senha</h5>
                            <p className="text-gray-600 dark:text-gray-400 mb-6">
                                Dica: Se possível, use uma senha que contenha números, letras maiúsculas, minúsculas e caracteres especiais.
                            </p>
                            <button className="bg-purple-900 hover:bg-purple-800 text-white font-bold py-3 px-8 rounded-full shadow-lg transition-all">
                                ALTERAR SENHA
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Settings;
