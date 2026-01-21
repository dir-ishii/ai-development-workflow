'use client';

import { useState, useMemo, useEffect } from 'react';

type TransactionType = 'income' | 'expense';

interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  category: string;
  description: string;
  date: string;
}

const CATEGORIES = {
  income: ['給与', '副業', 'その他収入'],
  expense: ['食費', '住居費', '交通費', '娯楽費', '光熱費', 'その他支出']
};

export default function Home() {
  const [activeTab, setActiveTab] = useState<'overview' | 'history' | 'breakdown'>('overview');
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });

  // Form state
  const [transactionType, setTransactionType] = useState<TransactionType>('expense');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  });

  // Edit state
  const [editingId, setEditingId] = useState<string | null>(null);

  // Load from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem('transactions');
    if (saved) {
      setTransactions(JSON.parse(saved));
    }
  }, []);

  // Save to localStorage whenever transactions change
  const saveTransactions = (newTransactions: Transaction[]) => {
    setTransactions(newTransactions);
    localStorage.setItem('transactions', JSON.stringify(newTransactions));
  };

  // Filter transactions by selected month
  const filteredTransactions = useMemo(() => {
    return transactions.filter(t => t.date.startsWith(selectedMonth));
  }, [transactions, selectedMonth]);

  // Calculate totals
  const totals = useMemo(() => {
    const income = filteredTransactions
      .filter(t => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0);
    const expense = filteredTransactions
      .filter(t => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0);
    const balance = income - expense;
    return { income, expense, balance };
  }, [filteredTransactions]);

  // Calculate category breakdown
  const categoryBreakdown = useMemo(() => {
    const breakdown: Record<string, { income: number; expense: number }> = {};

    filteredTransactions.forEach(t => {
      if (!breakdown[t.category]) {
        breakdown[t.category] = { income: 0, expense: 0 };
      }
      breakdown[t.category][t.type] += t.amount;
    });

    return breakdown;
  }, [filteredTransactions]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!amount || !category) return;

    const newTransaction: Transaction = {
      id: editingId || Date.now().toString(),
      type: transactionType,
      amount: parseInt(amount),
      category,
      description,
      date
    };

    if (editingId) {
      saveTransactions(transactions.map(t => t.id === editingId ? newTransaction : t));
      setEditingId(null);
    } else {
      saveTransactions([...transactions, newTransaction]);
    }

    // Reset form
    setAmount('');
    setCategory('');
    setDescription('');
    setTransactionType('expense');
    const now = new Date();
    setDate(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`);
  };

  const handleEdit = (transaction: Transaction) => {
    setEditingId(transaction.id);
    setTransactionType(transaction.type);
    setAmount(transaction.amount.toString());
    setCategory(transaction.category);
    setDescription(transaction.description);
    setDate(transaction.date);
    setActiveTab('overview');
  };

  const handleDelete = (id: string) => {
    if (confirm('この取引を削除しますか?')) {
      saveTransactions(transactions.filter(t => t.id !== id));
    }
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setAmount('');
    setCategory('');
    setDescription('');
    setTransactionType('expense');
    const now = new Date();
    setDate(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`);
  };

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}`;
  };

  const formatMonth = (monthStr: string) => {
    const [year, month] = monthStr.split('-');
    return `${year}年${parseInt(month)}月`;
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold flex items-center justify-center gap-2 mb-2">
            <span>💳</span>
            <span>家計簿アプリ</span>
          </h1>
          <p className="text-gray-600">収入と支出を記録して、家計を管理しましょう</p>
        </div>

        {/* Tabs */}
        <div className="bg-white rounded-lg shadow-sm mb-6">
          <div className="flex border-b">
            <button
              onClick={() => setActiveTab('overview')}
              className={`flex-1 py-3 px-4 text-center font-medium transition-colors ${
                activeTab === 'overview'
                  ? 'border-b-2 border-blue-500 text-blue-600'
                  : 'text-gray-600 hover:text-gray-800'
              }`}
            >
              📊 概要
            </button>
            <button
              onClick={() => setActiveTab('history')}
              className={`flex-1 py-3 px-4 text-center font-medium transition-colors ${
                activeTab === 'history'
                  ? 'border-b-2 border-blue-500 text-blue-600'
                  : 'text-gray-600 hover:text-gray-800'
              }`}
            >
              ≡ 取引履歴
            </button>
            <button
              onClick={() => setActiveTab('breakdown')}
              className={`flex-1 py-3 px-4 text-center font-medium transition-colors ${
                activeTab === 'breakdown'
                  ? 'border-b-2 border-blue-500 text-blue-600'
                  : 'text-gray-600 hover:text-gray-800'
              }`}
            >
              ⊙ カテゴリ内訳
            </button>
          </div>
        </div>

        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* Month Selector and Summary */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h2 className="text-lg font-bold text-center mb-4">
                {formatMonth(selectedMonth)}の収支
              </h2>

              <div className="grid grid-cols-3 gap-4">
                <div className="bg-green-50 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-gray-600">収入</span>
                    <span className="text-green-500">📈</span>
                  </div>
                  <div className="text-2xl font-bold text-green-600">¥{totals.income.toLocaleString()}</div>
                  <div className="text-xs text-gray-500">{filteredTransactions.filter(t => t.type === 'income').length}件の取引</div>
                </div>

                <div className="bg-red-50 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-gray-600">支出</span>
                    <span className="text-red-500">📉</span>
                  </div>
                  <div className="text-2xl font-bold text-red-600">¥{totals.expense.toLocaleString()}</div>
                  <div className="text-xs text-gray-500">{filteredTransactions.filter(t => t.type === 'expense').length}件の取引</div>
                </div>

                <div className="bg-gray-50 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-gray-600">収支</span>
                    <span>💰</span>
                  </div>
                  <div className={`text-2xl font-bold ${totals.balance >= 0 ? 'text-blue-600' : 'text-red-600'}`}>
                    {totals.balance >= 0 ? '' : '-'}¥{Math.abs(totals.balance).toLocaleString()}
                  </div>
                  <div className="text-xs text-gray-500">差分</div>
                </div>
              </div>
            </div>

            {/* Add Transaction Form */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h3 className="text-lg font-bold mb-4">+ 新しい取引を追加</h3>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">取引種類</label>
                  <div className="flex gap-4">
                    <button
                      type="button"
                      onClick={() => setTransactionType('income')}
                      className={`flex-1 py-2 px-4 rounded-lg font-medium transition-colors ${
                        transactionType === 'income'
                          ? 'bg-green-500 text-white'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      収入
                    </button>
                    <button
                      type="button"
                      onClick={() => setTransactionType('expense')}
                      className={`flex-1 py-2 px-4 rounded-lg font-medium transition-colors ${
                        transactionType === 'expense'
                          ? 'bg-red-500 text-white'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      支出
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">金額</label>
                    <input
                      type="number"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      placeholder="¥ 0"
                      className="w-full px-4 py-2 bg-gray-50 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">日付</label>
                    <input
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full px-4 py-2 bg-gray-50 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">カテゴリ</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-4 py-2 bg-gray-50 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  >
                    <option value="">カテゴリを選択してください</option>
                    {CATEGORIES[transactionType].map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">説明（任意）</label>
                  <input
                    type="text"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="詳細を入力してください"
                    className="w-full px-4 py-2 bg-gray-50 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="flex-1 bg-black text-white py-3 rounded-lg font-medium hover:bg-gray-800 transition-colors"
                  >
                    {editingId ? '更新' : '追加'}
                  </button>
                  {editingId && (
                    <button
                      type="button"
                      onClick={handleCancelEdit}
                      className="px-6 bg-gray-200 text-gray-700 py-3 rounded-lg font-medium hover:bg-gray-300 transition-colors"
                    >
                      キャンセル
                    </button>
                  )}
                </div>
              </form>
            </div>
          </div>
        )}

        {/* History Tab */}
        {activeTab === 'history' && (
          <div className="space-y-6">
            {/* Month Selector */}
            <div className="bg-white rounded-lg shadow-sm p-4">
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="w-full px-4 py-2 bg-gray-50 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Transactions List */}
            <div className="bg-white rounded-lg shadow-sm overflow-hidden">
              {filteredTransactions.length === 0 ? (
                <div className="p-8 text-center text-gray-500">
                  <p>取引履歴がありません</p>
                </div>
              ) : (
                <div className="divide-y">
                  {filteredTransactions
                    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                    .map(transaction => (
                      <div key={transaction.id} className="p-4 hover:bg-gray-50 transition-colors">
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-1">
                              <span className={`px-2 py-1 text-xs font-medium rounded ${
                                transaction.type === 'income'
                                  ? 'bg-green-100 text-green-700'
                                  : 'bg-red-100 text-red-700'
                              }`}>
                                {transaction.type === 'income' ? '収入' : '支出'}
                              </span>
                              <span className="font-medium">{transaction.category}</span>
                              <span className="text-sm text-gray-500">
                                {formatDate(transaction.date)}
                              </span>
                            </div>
                            {transaction.description && (
                              <p className="text-sm text-gray-600">{transaction.description}</p>
                            )}
                          </div>
                          <div className="flex items-center gap-4">
                            <span className={`text-lg font-bold ${
                              transaction.type === 'income' ? 'text-green-600' : 'text-red-600'
                            }`}>
                              {transaction.type === 'income' ? '+' : '-'}¥{transaction.amount.toLocaleString()}
                            </span>
                            <div className="flex gap-2">
                              <button
                                onClick={() => handleEdit(transaction)}
                                className="px-3 py-1 text-sm bg-blue-50 text-blue-600 rounded hover:bg-blue-100 transition-colors"
                              >
                                編集
                              </button>
                              <button
                                onClick={() => handleDelete(transaction.id)}
                                className="px-3 py-1 text-sm bg-red-50 text-red-600 rounded hover:bg-red-100 transition-colors"
                              >
                                削除
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Breakdown Tab */}
        {activeTab === 'breakdown' && (
          <div className="space-y-6">
            {/* Month Selector */}
            <div className="bg-white rounded-lg shadow-sm p-4">
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="w-full px-4 py-2 bg-gray-50 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Summary */}
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white rounded-lg shadow-sm p-6">
                <h3 className="text-lg font-bold mb-4 text-green-600">収入内訳</h3>
                <div className="space-y-3">
                  {Object.entries(categoryBreakdown)
                    .filter(([_, amounts]) => amounts.income > 0)
                    .sort((a, b) => b[1].income - a[1].income)
                    .map(([cat, amounts]) => (
                      <div key={cat} className="flex justify-between items-center">
                        <span className="text-gray-700">{cat}</span>
                        <span className="font-bold text-green-600">¥{amounts.income.toLocaleString()}</span>
                      </div>
                    ))}
                  {Object.values(categoryBreakdown).every(v => v.income === 0) && (
                    <p className="text-gray-500 text-sm">収入データがありません</p>
                  )}
                </div>
                <div className="mt-4 pt-4 border-t border-gray-200">
                  <div className="flex justify-between items-center font-bold">
                    <span>合計</span>
                    <span className="text-green-600">¥{totals.income.toLocaleString()}</span>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow-sm p-6">
                <h3 className="text-lg font-bold mb-4 text-red-600">支出内訳</h3>
                <div className="space-y-3">
                  {Object.entries(categoryBreakdown)
                    .filter(([_, amounts]) => amounts.expense > 0)
                    .sort((a, b) => b[1].expense - a[1].expense)
                    .map(([cat, amounts]) => (
                      <div key={cat} className="flex justify-between items-center">
                        <span className="text-gray-700">{cat}</span>
                        <span className="font-bold text-red-600">¥{amounts.expense.toLocaleString()}</span>
                      </div>
                    ))}
                  {Object.values(categoryBreakdown).every(v => v.expense === 0) && (
                    <p className="text-gray-500 text-sm">支出データがありません</p>
                  )}
                </div>
                <div className="mt-4 pt-4 border-t border-gray-200">
                  <div className="flex justify-between items-center font-bold">
                    <span>合計</span>
                    <span className="text-red-600">¥{totals.expense.toLocaleString()}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Category Table */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h3 className="text-lg font-bold mb-4">カテゴリ別詳細</h3>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">カテゴリ</th>
                      <th className="px-4 py-3 text-right text-sm font-medium text-gray-700">収入</th>
                      <th className="px-4 py-3 text-right text-sm font-medium text-gray-700">支出</th>
                      <th className="px-4 py-3 text-right text-sm font-medium text-gray-700">差額</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {Object.entries(categoryBreakdown).map(([cat, amounts]) => (
                      <tr key={cat} className="hover:bg-gray-50">
                        <td className="px-4 py-3 text-sm font-medium">{cat}</td>
                        <td className="px-4 py-3 text-sm text-right text-green-600">
                          {amounts.income > 0 ? `¥${amounts.income.toLocaleString()}` : '-'}
                        </td>
                        <td className="px-4 py-3 text-sm text-right text-red-600">
                          {amounts.expense > 0 ? `¥${amounts.expense.toLocaleString()}` : '-'}
                        </td>
                        <td className={`px-4 py-3 text-sm text-right font-medium ${
                          amounts.income - amounts.expense >= 0 ? 'text-blue-600' : 'text-red-600'
                        }`}>
                          {amounts.income - amounts.expense >= 0 ? '+' : '-'}
                          ¥{Math.abs(amounts.income - amounts.expense).toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="bg-gray-50 font-bold">
                    <tr>
                      <td className="px-4 py-3 text-sm">合計</td>
                      <td className="px-4 py-3 text-sm text-right text-green-600">¥{totals.income.toLocaleString()}</td>
                      <td className="px-4 py-3 text-sm text-right text-red-600">¥{totals.expense.toLocaleString()}</td>
                      <td className={`px-4 py-3 text-sm text-right ${
                        totals.balance >= 0 ? 'text-blue-600' : 'text-red-600'
                      }`}>
                        {totals.balance >= 0 ? '+' : '-'}¥{Math.abs(totals.balance).toLocaleString()}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
