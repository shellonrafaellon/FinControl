
import React, { useState, useMemo } from 'react';
import type { Category, TransactionType } from '../types';

// --- MOCK DATA & CONSTANTS ---

const AVAILABLE_ICONS = [
    { id: 'utensils', icon: <i className="fas fa-utensils"></i>, label: 'Alimentação' },
    { id: 'car', icon: <i className="fas fa-car"></i>, label: 'Transporte' },
    { id: 'tshirt', icon: <i className="fas fa-tshirt"></i>, label: 'Vestuário' },
    { id: 'file-invoice', icon: <i className="fas fa-file-invoice-dollar"></i>, label: 'Contas' },
    { id: 'home', icon: <i className="fas fa-home"></i>, label: 'Moradia' },
    { id: 'heart-pulse', icon: <i className="fas fa-heart-pulse"></i>, label: 'Saúde' },
    { id: 'graduation-cap', icon: <i className="fas fa-graduation-cap"></i>, label: 'Educação' },
    { id: 'gamepad', icon: <i className="fas fa-gamepad"></i>, label: 'Lazer' },
    { id: 'briefcase', icon: <i className="fas fa-briefcase"></i>, label: 'Trabalho' },
    { id: 'money-bill-wave', icon: <i className="fas fa-money-bill-wave"></i>, label: 'Dinheiro' },
    { id: 'seedling', icon: <i className="fas fa-seedling"></i>, label: 'Investimento' },
    { id: 'plane', icon: <i className="fas fa-plane"></i>, label: 'Viagem' },
];

const AVAILABLE_COLORS = [
    '#0ea5e9', // Blue
    '#9333ea', // Purple
    '#65a30d', // Green
    '#f97316', // Orange
    '#ef4444', // Red
    '#14b8a6', // Teal
    '#f59e0b', // Amber
    '#6366f1', // Indigo
];

interface CategoriesProps {
    categories: Category[];
    setCategories: React.Dispatch<React.SetStateAction<Category[]>>;
}

const Categories: React.FC<CategoriesProps> = ({ categories, setCategories }) => {
    // State
    const [activeType, setActiveType] = useState<TransactionType>('expense');
    const [searchQuery, setSearchQuery] = useState('');
    const [isTypeDropdownOpen, setIsTypeDropdownOpen] = useState(false);
    
    // Modal State
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingCategory, setEditingCategory] = useState<Category | null>(null);
    const [formData, setFormData] = useState({
        name: '',
        color: AVAILABLE_COLORS[0],
        iconId: AVAILABLE_ICONS[0].id
    });

    // Derived State
    const filteredCategories = useMemo(() => {
        return categories.filter(c => 
            c.type === activeType && 
            c.name.toLowerCase().includes(searchQuery.toLowerCase())
        );
    }, [categories, activeType, searchQuery]);

    // Handlers
    const handleOpenModal = (category?: Category) => {
        if (category) {
            setEditingCategory(category);
            setFormData({
                name: category.name,
                color: category.color,
                iconId: AVAILABLE_ICONS[0].id 
            });
        } else {
            setEditingCategory(null);
            setFormData({
                name: '',
                color: AVAILABLE_COLORS[0],
                iconId: AVAILABLE_ICONS[0].id
            });
        }
        setIsModalOpen(true);
    };

    const handleSave = (createAnother: boolean = false) => {
        if (!formData.name) return;

        const iconObj = AVAILABLE_ICONS.find(i => i.id === formData.iconId);
        
        const newCategory: Category = {
            id: editingCategory ? editingCategory.id : Date.now().toString(),
            name: formData.name,
            type: activeType,
            color: formData.color,
            icon: iconObj ? iconObj.icon : <i className="fas fa-tag"></i>,
        };

        if (editingCategory) {
            setCategories(prev => prev.map(c => c.id === editingCategory.id ? newCategory : c));
        } else {
            setCategories(prev => [...prev, newCategory]);
        }

        if (createAnother) {
            setFormData({
                name: '',
                color: AVAILABLE_COLORS[0],
                iconId: AVAILABLE_ICONS[0].id
            });
            setEditingCategory(null);
        } else {
            setIsModalOpen(false);
        }
    };

    const handleDelete = (id: string) => {
        if (window.confirm('Deseja realmente excluir esta categoria?')) {
            setCategories(prev => prev.filter(c => c.id !== id));
        }
    };

    const handleTypeSelect = (type: TransactionType) => {
        setActiveType(type);
        setIsTypeDropdownOpen(false);
    };

    return (
        <div className="space-y-6 relative h-full flex flex-col">
            {/* HEADER */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-gray-50 dark:bg-gray-900/50 p-1 rounded-xl">
                
                {/* Category Type Dropdown */}
                <div className="relative z-20">
                    <button 
                        onClick={() => setIsTypeDropdownOpen(!isTypeDropdownOpen)}
                        className={`px-6 py-3 rounded-full font-bold text-white shadow-lg flex items-center gap-3 transition-all transform hover:-translate-y-0.5 ${activeType === 'expense' ? 'bg-red-600 hover:bg-red-700' : 'bg-green-600 hover:bg-green-700'}`}
                    >
                        <span>{activeType === 'expense' ? 'Categoria de Despesas' : 'Categoria de Receitas'}</span>
                        <i className={`fas fa-chevron-down transition-transform ${isTypeDropdownOpen ? 'rotate-180' : ''}`}></i>
                    </button>

                    {isTypeDropdownOpen && (
                        <div className="absolute top-full left-0 mt-2 w-full min-w-[240px] bg-white dark:bg-gray-800 rounded-xl shadow-xl border border-gray-100 dark:border-gray-700 overflow-hidden animate-fade-in-down">
                            <button 
                                onClick={() => handleTypeSelect('expense')}
                                className="w-full text-left px-4 py-3 hover:bg-red-50 dark:hover:bg-red-900/20 flex items-center gap-3 transition-colors"
                            >
                                <div className="w-8 h-8 rounded-full bg-red-100 text-red-600 flex items-center justify-center"><i className="fas fa-minus"></i></div>
                                <span className="font-bold text-gray-700 dark:text-gray-200">Despesas</span>
                            </button>
                            <button 
                                onClick={() => handleTypeSelect('income')}
                                className="w-full text-left px-4 py-3 hover:bg-green-50 dark:hover:bg-green-900/20 flex items-center gap-3 transition-colors"
                            >
                                <div className="w-8 h-8 rounded-full bg-green-100 text-green-600 flex items-center justify-center"><i className="fas fa-plus"></i></div>
                                <span className="font-bold text-gray-700 dark:text-gray-200">Receitas</span>
                            </button>
                        </div>
                    )}
                </div>

                {/* Actions Toolbar */}
                <div className="flex items-center gap-3">
                    <button 
                        onClick={() => handleOpenModal()}
                        className="w-10 h-10 rounded-full bg-white dark:bg-gray-800 text-gray-500 hover:text-primary-600 shadow-sm border border-gray-200 dark:border-gray-700 flex items-center justify-center transition-all hover:shadow-md"
                        title="Nova Categoria"
                    >
                        <i className="fas fa-plus"></i>
                    </button>
                    <div className="relative hidden sm:block">
                        <button className="w-10 h-10 rounded-full bg-white dark:bg-gray-800 text-gray-500 hover:text-primary-600 shadow-sm border border-gray-200 dark:border-gray-700 flex items-center justify-center transition-all hover:shadow-md">
                            <i className="fas fa-search"></i>
                        </button>
                    </div>
                </div>
            </div>

            {/* LIST CARD */}
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 flex flex-col flex-1 overflow-hidden">
                
                {/* Table Header */}
                <div className="grid grid-cols-12 gap-4 p-4 bg-gray-50/50 dark:bg-gray-700/30 border-b border-gray-200 dark:border-gray-700 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    <div className="col-span-5 sm:col-span-6">Nome</div>
                    <div className="col-span-2 text-center">Ícone</div>
                    <div className="col-span-2 text-center">Cor</div>
                    <div className="col-span-3 sm:col-span-2 text-right pr-4">Ações</div>
                </div>

                {/* List Items */}
                <div className="flex-1 overflow-y-auto custom-scrollbar">
                    {filteredCategories.length > 0 ? (
                        filteredCategories.map(cat => (
                            <div key={cat.id} className="grid grid-cols-12 gap-4 p-4 border-b border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/40 transition-colors items-center group">
                                
                                {/* Name */}
                                <div className="col-span-5 sm:col-span-6 font-semibold text-gray-700 dark:text-gray-200 truncate">
                                    {cat.name}
                                </div>

                                {/* Icon */}
                                <div className="col-span-2 flex justify-center">
                                    <div className="text-gray-500 dark:text-gray-400 text-lg">
                                        {cat.icon}
                                    </div>
                                </div>

                                {/* Color */}
                                <div className="col-span-2 flex justify-center">
                                    <div className="w-4 h-4 rounded-full" style={{ backgroundColor: cat.color }}></div>
                                </div>

                                {/* Actions */}
                                <div className="col-span-3 sm:col-span-2 flex justify-end items-center gap-2 pr-2">
                                    <button 
                                        onClick={() => handleOpenModal(cat)} 
                                        className="text-gray-400 hover:text-blue-500 transition-colors p-2 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-full"
                                        title="Editar"
                                    >
                                        <i className="fas fa-pen"></i>
                                    </button>
                                    <button 
                                        onClick={() => handleDelete(cat.id)}
                                        className="text-gray-400 hover:text-red-500 transition-colors p-2 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-full"
                                        title="Excluir"
                                    >
                                        <i className="fas fa-trash"></i> 
                                    </button>
                                </div>
                            </div>
                        ))
                    ) : (
                        <div className="p-10 text-center text-gray-400">
                            Nenhuma categoria encontrada.
                        </div>
                    )}
                </div>

                {/* Footer / Pagination */}
                <div className="p-4 border-t border-gray-200 dark:border-gray-700 flex justify-between items-center text-sm text-gray-500 dark:text-gray-400 bg-gray-50/30 dark:bg-gray-800">
                    <div className="hidden sm:block"></div> {/* Spacer */}
                    <div className="flex items-center gap-4">
                        <span className="hidden sm:inline">Linhas por página: 50</span>
                        <span>1-{filteredCategories.length} de {filteredCategories.length}</span>
                        <div className="flex gap-2 text-gray-400">
                            <button className="hover:text-gray-600"><i className="fas fa-chevron-left"></i></button>
                            <button className="hover:text-gray-600"><i className="fas fa-chevron-right"></i></button>
                        </div>
                    </div>
                </div>
            </div>

            {/* --- MODAL --- */}
            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setIsModalOpen(false)}></div>
                    
                    <div className="relative bg-white dark:bg-gray-800 rounded-3xl shadow-2xl w-full max-w-xl overflow-hidden animate-slide-up flex flex-col">
                        
                        {/* Modal Header */}
                        <div className="p-6 flex justify-between items-center">
                            <h3 className="text-2xl font-bold text-gray-800 dark:text-white">
                                {editingCategory ? 'Editar categoria' : 'Cadastrar nova categoria'}
                            </h3>
                            <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                                <i className="fas fa-times text-xl"></i>
                            </button>
                        </div>

                        <div className="p-6 pt-0 space-y-8">
                            
                            {/* Name Input */}
                            <div>
                                <label className="block text-gray-500 text-sm font-medium mb-2">Nome</label>
                                <input 
                                    type="text" 
                                    value={formData.name}
                                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                                    className="w-full border-b-2 border-gray-300 dark:border-gray-600 focus:border-gray-800 dark:focus:border-white bg-transparent outline-none py-2 text-lg text-gray-800 dark:text-white transition-colors"
                                    placeholder="Ex: Alimentação"
                                    autoFocus
                                />
                            </div>

                            {/* Color Picker */}
                            <div>
                                <div className="flex items-center gap-2 mb-3 text-gray-500">
                                    <i className="fas fa-palette"></i>
                                    <span className="text-sm font-medium">Cor da categoria</span>
                                </div>
                                <div className="flex flex-wrap items-center gap-3">
                                    {AVAILABLE_COLORS.map(color => (
                                        <button
                                            key={color}
                                            onClick={() => setFormData({...formData, color})}
                                            className={`w-10 h-10 rounded-full transition-transform hover:scale-110 flex items-center justify-center relative ${formData.color === color ? 'scale-110' : ''}`}
                                            style={{ backgroundColor: color }}
                                        >
                                            {formData.color === color && (
                                                <div className="w-10 h-10 rounded-full border-2 border-white dark:border-gray-800 flex items-center justify-center">
                                                    <i className="fas fa-check text-white text-sm"></i>
                                                </div>
                                            )}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Icon Picker */}
                            <div>
                                <div className="flex items-center gap-2 mb-3 text-gray-500">
                                    <i className="far fa-image"></i>
                                    <span className="text-sm font-medium">Ícone</span>
                                </div>
                                <div className="flex flex-wrap items-center gap-3 max-h-32 overflow-y-auto custom-scrollbar p-1">
                                    {AVAILABLE_ICONS.map(iconItem => (
                                        <button
                                            key={iconItem.id}
                                            onClick={() => setFormData({...formData, iconId: iconItem.id})}
                                            className={`w-12 h-12 rounded-full flex items-center justify-center text-xl transition-all ${
                                                formData.iconId === iconItem.id 
                                                ? 'bg-gray-400 text-white shadow-inner ring-2 ring-offset-2 ring-gray-400 dark:ring-offset-gray-800' 
                                                : 'bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400 hover:bg-gray-200'
                                            }`}
                                        >
                                            {iconItem.icon}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Footer Buttons */}
                            <div className="pt-4 flex items-center justify-between gap-4">
                                <button 
                                    onClick={() => handleSave(true)}
                                    className="text-gray-500 hover:text-gray-800 dark:hover:text-white font-bold text-sm uppercase transition-colors"
                                >
                                    Salvar e criar nova
                                </button>
                                <button 
                                    onClick={() => handleSave(false)}
                                    className={`px-10 py-3 rounded-full font-bold text-white shadow-lg transition-all transform hover:-translate-y-0.5 ${formData.name ? 'bg-gray-300 hover:bg-gray-400 text-gray-600' : 'bg-gray-200 text-gray-400 cursor-not-allowed'}`}
                                    style={{ backgroundColor: formData.name ? '#e5e7eb' : undefined, color: formData.name ? '#4b5563' : undefined }}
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
};

export default Categories;
