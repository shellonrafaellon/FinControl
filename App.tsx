
import React, { useState, createContext, useContext, useEffect, ReactNode } from 'react';
import { HashRouter, Routes, Route, NavLink, useLocation } from 'react-router-dom';
import Dashboard from './components/Dashboard';
import Transactions from './components/Transactions';
import Accounts from './components/Accounts';
import CreditCards from './components/CreditCards';
import Budgets from './components/Budgets';
import { ICONS, getIconJSX } from './constants';
import Reports from './components/Reports';
import Goals from './components/Goals';
import Investments from './components/Investments';
import Categories from './components/Categories';
import Performance from './components/Performance';
import Settings from './components/Settings';
import type { Account, Category, DashboardConfig, Transaction } from './types';
import { supabase } from './supabaseClient';

type Theme = 'light' | 'dark';

interface ThemeContextType {
  theme: Theme;
  toggleTheme: () => void;
}

export const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};

const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [theme, setTheme] = useState<Theme>(() => {
        try {
            const savedTheme = localStorage.getItem('theme');
            if (savedTheme === 'dark' || savedTheme === 'light') {
                return savedTheme;
            }
        } catch (error) {
            console.warn("Could not access localStorage to get theme.", error);
        }
        return 'light';
    });

    useEffect(() => {
        const root = window.document.documentElement;
        if (theme === 'dark') {
            root.classList.add('dark');
        } else {
            root.classList.remove('dark');
        }
        try {
            localStorage.setItem('theme', theme);
        } catch (error) {
            console.warn("Could not access localStorage to set theme.", error);
        }
    }, [theme]);

  const toggleTheme = () => {
    setTheme((prevTheme) => (prevTheme === 'light' ? 'dark' : 'light'));
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

interface NavItemProps {
    to: string;
    icon: ReactNode;
    label: string;
    onLinkClick: () => void;
    isCollapsed: boolean;
    isSubItem?: boolean;
}

const NavItem: React.FC<NavItemProps> = ({ to, icon, label, onLinkClick, isCollapsed, isSubItem = false }) => (
    <NavLink
        to={to}
        onClick={onLinkClick}
        title={isCollapsed ? label : undefined}
        className={({ isActive }) =>
            `flex items-center p-3 my-1 rounded-lg transition-all duration-200 ${
                isActive
                    ? 'bg-primary-500 text-white shadow-md'
                    : 'text-gray-600 dark:text-gray-300 hover:bg-primary-100 dark:hover:bg-gray-700'
            } ${isSubItem ? 'pl-10 text-sm' : ''}`
        }
    >
        <span className={`w-6 h-6 flex items-center justify-center transition-all ${isCollapsed && !isSubItem ? 'mx-auto' : ''}`}>
            {icon}
        </span>
        <span className={`ml-3 font-medium whitespace-nowrap transition-opacity duration-200 ${
            isCollapsed ? 'opacity-0 w-0 overflow-hidden ml-0' : 'opacity-100'
        }`}>
            {label}
        </span>
    </NavLink>
);

interface SubMenuProps {
    icon: ReactNode;
    label: string;
    isCollapsed: boolean;
    isOpen: boolean;
    toggleOpen: () => void;
    children: ReactNode;
}

const SubMenu: React.FC<SubMenuProps> = ({ icon, label, isCollapsed, isOpen, toggleOpen, children }) => {
    return (
        <div className="my-1">
            <button
                onClick={toggleOpen}
                title={isCollapsed ? label : undefined}
                className={`w-full flex items-center justify-between p-3 rounded-lg transition-colors text-gray-600 dark:text-gray-300 hover:bg-primary-100 dark:hover:bg-gray-700`}
            >
                <div className={`flex items-center ${isCollapsed ? 'w-full justify-center' : ''}`}>
                     <span className={`w-6 h-6 flex items-center justify-center ${isCollapsed ? 'mx-auto' : ''}`}>
                        {icon}
                    </span>
                    <span className={`ml-3 font-medium whitespace-nowrap transition-opacity duration-200 ${
                        isCollapsed ? 'opacity-0 w-0 overflow-hidden ml-0' : 'opacity-100'
                    }`}>
                        {label}
                    </span>
                </div>
                {!isCollapsed && (
                    <span className={`text-xs transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}>
                        {ICONS.chevronDown}
                    </span>
                )}
            </button>
            <div className={`overflow-hidden transition-all duration-300 ease-in-out ${isOpen && !isCollapsed ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'}`}>
                {children}
            </div>
        </div>
    );
};


interface SidebarProps {
    isOpen: boolean;
    setIsOpen: (isOpen: boolean) => void;
    isCollapsed: boolean;
    toggleCollapse: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ isOpen, setIsOpen, isCollapsed, toggleCollapse }) => {
    const [isMoreOptionsOpen, setIsMoreOptionsOpen] = useState(false);

    const handleLinkClick = () => {
        if (window.innerWidth < 768) {
            setIsOpen(false);
        }
    };

    const handleMoreOptionsClick = () => {
        if (isCollapsed) {
            toggleCollapse();
            setIsMoreOptionsOpen(true);
        } else {
            setIsMoreOptionsOpen(!isMoreOptionsOpen);
        }
    };

    return (
        <>
            <aside
                className={`fixed top-0 left-0 z-40 h-screen bg-white dark:bg-gray-800 shadow-lg transition-all duration-300 ease-in-out border-r border-gray-200 dark:border-gray-700 flex flex-col
                ${isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
                ${isCollapsed ? 'md:w-20' : 'md:w-64'}
                w-64`}
            >
                {/* Logo Section */}
                <div className={`flex items-center h-20 border-b dark:border-gray-700 transition-all ${isCollapsed ? 'justify-center' : 'px-6'}`}>
                    <div className="text-2xl font-bold text-primary-600 dark:text-primary-400 flex items-center">
                        {ICONS.logo}
                        <span className={`ml-2 whitespace-nowrap transition-all duration-200 ${isCollapsed ? 'opacity-0 w-0 overflow-hidden' : 'opacity-100'}`}>
                            FinControl
                        </span>
                    </div>
                </div>

                {/* Navigation */}
                <nav className="flex-1 overflow-y-auto p-3 custom-scrollbar">
                    <NavItem to="/" icon={ICONS.dashboard} label="Dashboard" onLinkClick={handleLinkClick} isCollapsed={isCollapsed} />
                    <NavItem to="/accounts" icon={ICONS.accounts} label="Contas" onLinkClick={handleLinkClick} isCollapsed={isCollapsed} />
                    <NavItem to="/transactions" icon={ICONS.transactions} label="Transações" onLinkClick={handleLinkClick} isCollapsed={isCollapsed} />
                    
                    <NavItem to="/credit-cards" icon={ICONS.creditCard} label="Cartão de Crédito" onLinkClick={handleLinkClick} isCollapsed={isCollapsed} />
                    
                    <NavItem to="/investments" icon={ICONS.investments} label="Investimentos" onLinkClick={handleLinkClick} isCollapsed={isCollapsed} />

                    <NavItem to="/budgets" icon={ICONS.budgets} label="Planejamento" onLinkClick={handleLinkClick} isCollapsed={isCollapsed} />
                    <NavItem to="/reports" icon={ICONS.reports} label="Relatórios" onLinkClick={handleLinkClick} isCollapsed={isCollapsed} />

                    <div className="my-2 border-t border-gray-100 dark:border-gray-700"></div>

                    <SubMenu 
                        icon={ICONS.more} 
                        label="Mais Opções" 
                        isCollapsed={isCollapsed} 
                        isOpen={isMoreOptionsOpen} 
                        toggleOpen={handleMoreOptionsClick}
                    >
                        <NavItem to="/goals" icon={ICONS.goals} label="Objetivos" onLinkClick={handleLinkClick} isCollapsed={isCollapsed} isSubItem />
                        <NavItem to="/categories" icon={ICONS.categories} label="Categorias" onLinkClick={handleLinkClick} isCollapsed={isCollapsed} isSubItem />
                        <NavItem to="/performance" icon={ICONS.performance} label="Meu Desempenho" onLinkClick={handleLinkClick} isCollapsed={isCollapsed} isSubItem />
                    </SubMenu>

                     <div className="my-2 border-t border-gray-100 dark:border-gray-700"></div>

                     <NavItem to="/settings" icon={ICONS.settings} label="Configurações" onLinkClick={handleLinkClick} isCollapsed={isCollapsed} />
                     
                </nav>

                {/* Toggle Collapse Button (Desktop Only) */}
                <div className="hidden md:flex p-3 border-t dark:border-gray-700 justify-end">
                    <button 
                        onClick={toggleCollapse}
                        className="p-2 rounded-lg text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-700 transition-colors w-full flex justify-center"
                    >
                        {isCollapsed ? ICONS.chevronRight : ICONS.chevronLeft}
                    </button>
                </div>
            </aside>
            
            {/* Mobile Overlay */}
            {isOpen && <div className="fixed inset-0 bg-black opacity-50 z-30 md:hidden" onClick={() => setIsOpen(false)}></div>}
        </>
    );
};

const Header: React.FC<{ onMenuClick: () => void; }> = ({ onMenuClick }) => {
    const { toggleTheme, theme } = useTheme();
    const location = useLocation();

    const getPageTitle = () => {
        switch (location.pathname) {
            case '/': return 'Dashboard';
            case '/transactions': return 'Transações';
            case '/accounts': return 'Minhas Contas';
            case '/credit-cards': return 'Cartões de Crédito';
            case '/investments': return 'Investimentos';
            case '/budgets': return 'Planejamento e Orçamento';
            case '/goals': return 'Metas e Objetivos';
            case '/categories': return 'Categorias';
            case '/reports': return 'Relatórios Detalhados';
            case '/settings': return 'Configurações';
            case '/performance': return 'Meu Desempenho';
            default: return 'FinControl';
        }
    };

    return (
        <header className="bg-white dark:bg-gray-800 shadow-sm border-b border-gray-200 dark:border-gray-700 p-4 flex items-center justify-between sticky top-0 z-20 h-16">
            <div className="flex items-center">
                <button onClick={onMenuClick} className="text-gray-600 dark:text-gray-300 md:hidden mr-4">
                    <i className="fas fa-bars text-xl"></i>
                </button>
                <h1 className="text-xl sm:text-2xl font-bold text-gray-800 dark:text-white truncate">{getPageTitle()}</h1>
            </div>
            <div className="flex items-center space-x-4">
                <button onClick={toggleTheme} className="p-2 rounded-full text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
                    {theme === 'light' ? <i className="fas fa-moon text-lg"></i> : <i className="fas fa-sun text-lg"></i>}
                </button>
                <div className="text-sm hidden sm:block text-gray-600 dark:text-gray-300">
                    Visitante
                </div>
                <div className="relative">
                    <button className="p-2 rounded-full text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
                        <i className="fas fa-bell text-lg"></i>
                        <span className="absolute top-1 right-1 h-2 w-2 bg-red-500 rounded-full border-2 border-white dark:border-gray-800"></span>
                    </button>
                </div>
                <img src="https://ui-avatars.com/api/?name=User&background=3b82f6&color=fff" alt="User Avatar" className="w-9 h-9 rounded-full border-2 border-white dark:border-gray-600 shadow-sm" />
            </div>
        </header>
    );
};

// Wrapper to pass context to Settings via props
const SettingsWrapper: React.FC<{ dashboardConfig: DashboardConfig, setDashboardConfig: (config: DashboardConfig) => void }> = ({ dashboardConfig, setDashboardConfig }) => {
    const { theme, toggleTheme } = useTheme();
    return (
        <Settings 
            theme={theme} 
            toggleTheme={toggleTheme} 
            dashboardConfig={dashboardConfig}
            setDashboardConfig={setDashboardConfig}
        />
    );
};


function App() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isDesktopCollapsed, setIsDesktopCollapsed] = useState(false);
  
  // State managed globally for data consistency
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);

  // Dashboard Config State
  const [dashboardConfig, setDashboardConfig] = useState<DashboardConfig>({
      expensesByCategory: true,
      incomeByCategory: true,
      budgetSummary: true,
      goals: false,
      creditCardInfo: true,
      summaryCards: true,
      monthlyBalanceChart: true, 
      expenseFrequency: false,
      pendingTransactions: false
  });

  // Fetch Data immediately on mount (No login required)
  useEffect(() => {
      fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
      try {
          // 1. Fetch Categories
          const { data: catsData } = await supabase.from('categories').select('*');
          if (catsData) {
              const formattedCats: Category[] = catsData.map((c: any) => ({
                  id: c.id,
                  name: c.name,
                  type: c.type,
                  color: c.color,
                  icon: getIconJSX(c.icon)
              }));
              setCategories(formattedCats);
          }

          // 2. Fetch Accounts
          const { data: accsData } = await supabase.from('accounts').select('*');
          if (accsData) {
              const formattedAccs: Account[] = accsData.map((a: any) => ({
                  id: a.id,
                  name: a.name,
                  type: a.type,
                  balance: parseFloat(a.balance),
                  institution: a.institution,
                  icon: getIconJSX(a.icon),
                  color: a.color,
                  includeInSum: a.include_in_sum,
                  last4: a.last4,
                  limit: a.limit_amount ? parseFloat(a.limit_amount) : undefined,
                  closingDay: a.closing_day,
                  dueDay: a.due_day,
                  brand: a.brand
              }));
              setAccounts(formattedAccs);
          }

          // 3. Fetch Transactions
          const { data: transData } = await supabase.from('transactions').select('*');
          if (transData) {
              const formattedTrans: Transaction[] = transData.map((t: any) => ({
                  id: t.id,
                  description: t.description,
                  amount: parseFloat(t.amount),
                  date: t.date,
                  categoryId: t.category_id,
                  accountId: t.account_id,
                  type: t.type,
                  status: t.status
              }));
              setTransactions(formattedTrans);
          }

      } catch (error) {
          console.error("Error fetching data:", error);
      }
  };

  // Helper to add transaction and update local state + DB
  const addTransaction = async (newTrx: Omit<Transaction, 'id'>) => {
      // Use a valid UUID for the demo user to avoid type errors if the column is UUID
      // Try to get logged in user first
      const { data: { user } } = await supabase.auth.getUser();
      const DEMO_USER_ID = '00000000-0000-0000-0000-000000000000';
      const userId = user?.id || DEMO_USER_ID;

      // Ensure foreign keys are present (basic validation)
      if (!newTrx.categoryId || !newTrx.accountId) {
          console.error("Missing categoryId or accountId", newTrx);
          alert("Erro: Categoria e Conta são obrigatórias.");
          throw new Error("Missing fields");
      }

      const { data, error } = await supabase.from('transactions').insert({
          user_id: userId,
          description: newTrx.description,
          amount: newTrx.amount,
          date: newTrx.date,
          category_id: newTrx.categoryId,
          account_id: newTrx.accountId,
          type: newTrx.type,
          status: newTrx.status
      }).select().single();

      if (error) {
          console.error('Error inserting transaction:', error);
          let errorMessage = 'Erro desconhecido';
          if (typeof error === 'string') errorMessage = error;
          else if (error instanceof Error) errorMessage = error.message;
          else if (typeof error === 'object' && error !== null) {
             errorMessage = (error as any).message || (error as any).details || JSON.stringify(error);
          }
          alert(`Erro ao salvar transação: ${errorMessage}`);
          throw error;
      }

      if (data) {
          const formattedT: Transaction = {
              id: data.id,
              description: data.description,
              amount: parseFloat(data.amount),
              date: data.date,
              categoryId: data.category_id,
              accountId: data.account_id,
              type: data.type,
              status: data.status
          };
          setTransactions(prev => [formattedT, ...prev]);

          // Update Account Balance locally (and ideally in DB via separate call or trigger)
          // Simple client-side update for immediate feedback
          const amountDelta = newTrx.type === 'income' ? newTrx.amount : -newTrx.amount;
          
          // Update Account in DB
          const account = accounts.find(a => a.id === newTrx.accountId);
          if (account) {
               const newBalance = account.balance + amountDelta;
               await supabase.from('accounts').update({ balance: newBalance }).eq('id', account.id);
               
               setAccounts(prev => prev.map(a => a.id === account.id ? { ...a, balance: newBalance } : a));
          }
      }
  };

  const updateTransaction = async (updatedTrx: Transaction) => {
    const oldTrx = transactions.find(t => t.id === updatedTrx.id);
    if (!oldTrx) return;

    const { error } = await supabase.from('transactions').update({
        description: updatedTrx.description,
        amount: updatedTrx.amount,
        date: updatedTrx.date,
        category_id: updatedTrx.categoryId,
        account_id: updatedTrx.accountId,
        type: updatedTrx.type,
        status: updatedTrx.status
    }).eq('id', updatedTrx.id);

    if (error) {
        console.error('Error updating transaction:', error);
        let errorMessage = 'Erro desconhecido';
          if (typeof error === 'string') errorMessage = error;
          else if (error instanceof Error) errorMessage = error.message;
          else if (typeof error === 'object' && error !== null) {
             errorMessage = (error as any).message || (error as any).details || JSON.stringify(error);
          }
        alert(`Erro ao atualizar transação: ${errorMessage}`);
        throw error;
    }

    setTransactions(prev => prev.map(t => t.id === updatedTrx.id ? updatedTrx : t));

    // Update Balances logic: Revert old transaction, Apply new transaction
    let currentAccounts = [...accounts];
    
    // Revert old transaction
    const oldAccIdx = currentAccounts.findIndex(a => a.id === oldTrx.accountId);
    if (oldAccIdx !== -1) {
        const oldDelta = oldTrx.type === 'income' ? oldTrx.amount : -oldTrx.amount;
        currentAccounts[oldAccIdx] = { ...currentAccounts[oldAccIdx], balance: currentAccounts[oldAccIdx].balance - oldDelta };
         // Update DB for old account
         await supabase.from('accounts').update({ balance: currentAccounts[oldAccIdx].balance }).eq('id', oldTrx.accountId);
    }

    // Apply new transaction
    // Need to re-find index in case it's the same account (it might have changed in previous step if index matches)
    const newAccIdx = currentAccounts.findIndex(a => a.id === updatedTrx.accountId);
    if (newAccIdx !== -1) {
         const newDelta = updatedTrx.type === 'income' ? updatedTrx.amount : -updatedTrx.amount;
         currentAccounts[newAccIdx] = { ...currentAccounts[newAccIdx], balance: currentAccounts[newAccIdx].balance + newDelta };
         // Update DB for new account
         await supabase.from('accounts').update({ balance: currentAccounts[newAccIdx].balance }).eq('id', updatedTrx.accountId);
    }
    
    setAccounts(currentAccounts);
};

const deleteTransaction = async (id: string) => {
    const trxToDelete = transactions.find(t => t.id === id);
    if (!trxToDelete) return;

    const { error } = await supabase.from('transactions').delete().eq('id', id);

    if (error) {
        console.error('Error deleting transaction:', error);
        let errorMessage = 'Erro desconhecido';
          if (typeof error === 'string') errorMessage = error;
          else if (error instanceof Error) errorMessage = error.message;
          else if (typeof error === 'object' && error !== null) {
             errorMessage = (error as any).message || (error as any).details || JSON.stringify(error);
          }
        alert(`Erro ao excluir transação: ${errorMessage}`);
        throw error;
    }

    setTransactions(prev => prev.filter(t => t.id !== id));

    // Revert balance
    const account = accounts.find(a => a.id === trxToDelete.accountId);
    if (account) {
        const amountDelta = trxToDelete.type === 'income' ? trxToDelete.amount : -trxToDelete.amount;
        const newBalance = account.balance - amountDelta;
        
        await supabase.from('accounts').update({ balance: newBalance }).eq('id', account.id);
        setAccounts(prev => prev.map(a => a.id === account.id ? { ...a, balance: newBalance } : a));
    }
};

  const handleUpdateAccount = (updatedAccount: Account) => {
      setAccounts(prev => prev.map(a => a.id === updatedAccount.id ? updatedAccount : a));
  };

  const toggleDesktopCollapse = () => {
    setIsDesktopCollapsed(!isDesktopCollapsed);
  };

  return (
    <ThemeProvider>
      <HashRouter>
        <div className="flex min-h-screen bg-gray-100 dark:bg-gray-900 text-gray-800 dark:text-gray-200 font-sans">
          <Sidebar 
            isOpen={isSidebarOpen} 
            setIsOpen={setIsSidebarOpen} 
            isCollapsed={isDesktopCollapsed} 
            toggleCollapse={toggleDesktopCollapse}
          />
          
          <div className={`flex-1 flex flex-col transition-all duration-300 ease-in-out ${isDesktopCollapsed ? 'md:ml-20' : 'md:ml-64'}`}>
            <Header onMenuClick={() => setIsSidebarOpen(!isSidebarOpen)} />
            <main className="flex-1 p-4 md:p-6 lg:p-8 overflow-x-hidden">
              <Routes>
                <Route path="/" element={<Dashboard accounts={accounts} categories={categories} transactions={transactions} config={dashboardConfig} />} />
                <Route 
                  path="/transactions" 
                  element={
                    <Transactions 
                      categories={categories} 
                      accounts={accounts} 
                      transactions={transactions} 
                      setTransactions={setTransactions} 
                      onAddTransaction={addTransaction} 
                      onUpdateTransaction={updateTransaction}
                      onDeleteTransaction={deleteTransaction}
                    />
                  } 
                />
                
                <Route path="/accounts" element={<Accounts viewType="banking" accounts={accounts} setAccounts={setAccounts} />} />
                <Route path="/credit-cards" element={<CreditCards />} />
                <Route path="/investments" element={<Investments />} />

                <Route path="/budgets" element={<Budgets />} />
                <Route path="/goals" element={<Goals accounts={accounts} updateAccountBalance={handleUpdateAccount} />} />
                <Route path="/reports" element={<Reports />} />
                
                <Route path="/categories" element={<Categories categories={categories} setCategories={setCategories} />} />
                
                <Route path="/performance" element={<Performance categories={categories} />} />

                <Route path="/settings" element={<SettingsWrapper dashboardConfig={dashboardConfig} setDashboardConfig={setDashboardConfig} />} />
              </Routes>
            </main>
          </div>
        </div>
      </HashRouter>
    </ThemeProvider>
  );
}

export default App;
