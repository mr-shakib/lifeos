'use client'

import { useSession } from 'next-auth/react'
import { useState, useEffect } from 'react'
import { 
  PlusIcon, 
  DollarSign, 
  TrendingUp, 
  TrendingDown,
  MoreHorizontalIcon,
  EditIcon,
  TrashIcon,
  FilterIcon,
  CalendarIcon,
  BarChart3Icon,
  PieChartIcon,
  ArrowUpIcon,
  ArrowDownIcon
} from 'lucide-react'
import TransactionModal from '@/components/TransactionModal'

interface Transaction {
  _id: string
  type: 'income' | 'expense'
  category: string
  amount: number
  description: string
  date: string
  createdAt: string
  updatedAt: string
}

interface FinanceSummary {
  totalIncome: number
  totalExpenses: number
  balance: number
  monthlyIncome: number
  monthlyExpenses: number
  monthlyBalance: number
}

interface CategoryData {
  category: string
  amount: number
  count: number
  percentage: number
}

export default function FinancePage() {
  const { data: session, status } = useSession()
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [loading, setLoading] = useState(true)
  const [typeFilter, setTypeFilter] = useState<'all' | 'income' | 'expense'>('all')
  const [dateRange, setDateRange] = useState<'all' | 'week' | 'month' | 'year'>('month')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingTransaction, setEditingTransaction] = useState<Transaction | undefined>()
  const [deletingTransactionId, setDeletingTransactionId] = useState<string | null>(null)
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null)

  // Fetch transactions from API
  const fetchTransactions = async () => {
    try {
      const response = await fetch('/api/finance')
      if (response.ok) {
        const data = await response.json()
        setTransactions(data)
      } else {
        console.error('Failed to fetch transactions')
      }
    } catch (error) {
      console.error('Error fetching transactions:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (session) {
      fetchTransactions()
    }
  }, [session])

  // Create new transaction
  const handleCreateTransaction = async (transactionData: Omit<Transaction, '_id' | 'createdAt' | 'updatedAt'>) => {
    try {
      const response = await fetch('/api/finance', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(transactionData),
      })

      if (response.ok) {
        await fetchTransactions() // Refresh transactions list
        setIsModalOpen(false)
      } else {
        throw new Error('Failed to create transaction')
      }
    } catch (error) {
      console.error('Error creating transaction:', error)
      throw error
    }
  }

  // Update transaction
  const handleUpdateTransaction = async (transactionData: Omit<Transaction, '_id' | 'createdAt' | 'updatedAt'>) => {
    if (!editingTransaction) return

    try {
      const response = await fetch(`/api/finance/${editingTransaction._id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(transactionData),
      })

      if (response.ok) {
        await fetchTransactions() // Refresh transactions list
        setEditingTransaction(undefined)
        setIsModalOpen(false)
      } else {
        throw new Error('Failed to update transaction')
      }
    } catch (error) {
      console.error('Error updating transaction:', error)
      throw error
    }
  }

  // Delete transaction
  const handleDeleteTransaction = async (transactionId: string) => {
    setDeletingTransactionId(transactionId)
    try {
      const response = await fetch(`/api/finance/${transactionId}`, {
        method: 'DELETE',
      })

      if (response.ok) {
        await fetchTransactions() // Refresh transactions list
      } else {
        throw new Error('Failed to delete transaction')
      }
    } catch (error) {
      console.error('Error deleting transaction:', error)
    } finally {
      setDeletingTransactionId(null)
    }
  }

  // Calculate date range
  const getDateRangeFilter = () => {
    const today = new Date()
    const startDate = new Date()
    
    switch (dateRange) {
      case 'week':
        startDate.setDate(today.getDate() - 7)
        break
      case 'month':
        startDate.setDate(today.getDate() - 30)
        break
      case 'year':
        startDate.setFullYear(today.getFullYear() - 1)
        break
      default:
        return null
    }
    
    return startDate
  }

  // Filter transactions
  const filteredTransactions = transactions.filter(transaction => {
    const typeMatch = typeFilter === 'all' || transaction.type === typeFilter
    
    const dateFilter = getDateRangeFilter()
    const dateMatch = !dateFilter || new Date(transaction.date) >= dateFilter
    
    return typeMatch && dateMatch
  })

  // Calculate summary
  const calculateSummary = (): FinanceSummary => {
    const income = filteredTransactions
      .filter(t => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0)
    
    const expenses = filteredTransactions
      .filter(t => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0)

    // Calculate monthly data (last 30 days)
    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
    
    const monthlyTransactions = transactions.filter(t => 
      new Date(t.date) >= thirtyDaysAgo
    )
    
    const monthlyIncome = monthlyTransactions
      .filter(t => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0)
    
    const monthlyExpenses = monthlyTransactions
      .filter(t => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0)

    return {
      totalIncome: income,
      totalExpenses: expenses,
      balance: income - expenses,
      monthlyIncome,
      monthlyExpenses,
      monthlyBalance: monthlyIncome - monthlyExpenses
    }
  }

  // Calculate category data for charts
  const calculateCategoryData = (type: 'income' | 'expense'): CategoryData[] => {
    const categoryTransactions = filteredTransactions.filter(t => t.type === type)
    const total = categoryTransactions.reduce((sum, t) => sum + t.amount, 0)
    
    const categoryMap = new Map<string, { amount: number, count: number }>()
    
    categoryTransactions.forEach(transaction => {
      const existing = categoryMap.get(transaction.category) || { amount: 0, count: 0 }
      categoryMap.set(transaction.category, {
        amount: existing.amount + transaction.amount,
        count: existing.count + 1
      })
    })

    return Array.from(categoryMap.entries())
      .map(([category, data]) => ({
        category,
        amount: data.amount,
        count: data.count,
        percentage: total > 0 ? (data.amount / total) * 100 : 0
      }))
      .sort((a, b) => b.amount - a.amount)
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount)
  }

  const getCategoryIcon = (category: string) => {
    const iconMap: { [key: string]: string } = {
      // Income
      'Salary': '💼',
      'Freelance': '🏆',
      'Business': '🏢',
      'Investments': '📈',
      'Gifts': '🎁',
      'Other Income': '💰',
      // Expenses
      'Food & Dining': '🍔',
      'Transportation': '🚗',
      'Shopping': '🛍️',
      'Entertainment': '🎬',
      'Bills & Utilities': '💡',
      'Healthcare': '🏥',
      'Education': '📚',
      'Travel': '✈️',
      'Personal Care': '💄',
      'Gifts & Donations': '🎁',
      'Other Expenses': '💳'
    }
    return iconMap[category] || '💰'
  }

  const summary = calculateSummary()
  const expenseCategories = calculateCategoryData('expense')
  const incomeCategories = calculateCategoryData('income')

  if (status === 'loading' || loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  if (!session) {
    return (
      <div className="text-center py-12">
        <DollarSign className="w-16 h-16 text-gray-300 mx-auto mb-4" />
        <h2 className="text-xl font-semibold text-gray-900 mb-2">Sign in to track your finances</h2>
        <p className="text-gray-600">Please sign in to manage your income and expenses.</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Finance Tracker</h1>
          <p className="text-gray-600 mt-1">Track your income and expenses</p>
        </div>
        <button 
          onClick={() => {
            setEditingTransaction(undefined)
            setIsModalOpen(true)
          }}
          className="mt-4 sm:mt-0 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 flex items-center space-x-2 transition-colors"
        >
          <PlusIcon className="w-4 h-4" />
          <span>Add Transaction</span>
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Balance</p>
              <p className={`text-2xl font-bold ${
                summary.balance >= 0 ? 'text-green-600' : 'text-red-600'
              }`}>
                {formatCurrency(summary.balance)}
              </p>
            </div>
            <div className={`p-3 rounded-full ${
              summary.balance >= 0 ? 'bg-green-100' : 'bg-red-100'
            }`}>
              <DollarSign className={`w-6 h-6 ${
                summary.balance >= 0 ? 'text-green-600' : 'text-red-600'
              }`} />
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Income</p>
              <p className="text-2xl font-bold text-green-600">
                {formatCurrency(summary.totalIncome)}
              </p>
            </div>
            <div className="p-3 rounded-full bg-green-100">
              <TrendingUp className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Expenses</p>
              <p className="text-2xl font-bold text-red-600">
                {formatCurrency(summary.totalExpenses)}
              </p>
            </div>
            <div className="p-3 rounded-full bg-red-100">
              <TrendingDown className="w-6 h-6 text-red-600" />
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Monthly Savings</p>
              <p className={`text-2xl font-bold ${
                summary.monthlyBalance >= 0 ? 'text-green-600' : 'text-red-600'
              }`}>
                {formatCurrency(summary.monthlyBalance)}
              </p>
            </div>
            <div className={`p-3 rounded-full ${
              summary.monthlyBalance >= 0 ? 'bg-green-100' : 'bg-red-100'
            }`}>
              {summary.monthlyBalance >= 0 ? (
                <ArrowUpIcon className="w-6 h-6 text-green-600" />
              ) : (
                <ArrowDownIcon className="w-6 h-6 text-red-600" />
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Expense Categories Chart */}
        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900 flex items-center space-x-2">
              <PieChartIcon className="w-5 h-5 text-blue-600" />
              <span>Expense Categories</span>
            </h3>
          </div>
          
          {expenseCategories.length > 0 ? (
            <div className="space-y-3">
              {expenseCategories.slice(0, 6).map((category, index) => (
                <div key={category.category} className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div 
                      className="w-4 h-4 rounded-full"
                      style={{ 
                        backgroundColor: `hsl(${(index * 60) % 360}, 70%, 60%)` 
                      }}
                    />
                    <span className="text-sm font-medium text-gray-900">
                      {getCategoryIcon(category.category)} {category.category}
                    </span>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-gray-900">
                      {formatCurrency(category.amount)}
                    </p>
                    <p className="text-xs text-gray-500">
                      {category.percentage.toFixed(1)}%
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <PieChartIcon className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500">No expense data available</p>
            </div>
          )}
        </div>

        {/* Income Categories Chart */}
        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900 flex items-center space-x-2">
              <BarChart3Icon className="w-5 h-5 text-green-600" />
              <span>Income Sources</span>
            </h3>
          </div>
          
          {incomeCategories.length > 0 ? (
            <div className="space-y-3">
              {incomeCategories.slice(0, 6).map((category, index) => (
                <div key={category.category} className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div 
                      className="w-4 h-4 rounded-full"
                      style={{ 
                        backgroundColor: `hsl(${120 + (index * 30)}, 70%, 60%)` 
                      }}
                    />
                    <span className="text-sm font-medium text-gray-900">
                      {getCategoryIcon(category.category)} {category.category}
                    </span>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-gray-900">
                      {formatCurrency(category.amount)}
                    </p>
                    <p className="text-xs text-gray-500">
                      {category.percentage.toFixed(1)}%
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <BarChart3Icon className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500">No income data available</p>
            </div>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex items-center space-x-2">
          <FilterIcon className="w-4 h-4 text-gray-500" />
          <span className="text-sm font-medium text-gray-700">Type:</span>
          <div className="flex space-x-1">
            {(['all', 'income', 'expense'] as const).map((type) => (
              <button
                key={type}
                onClick={() => setTypeFilter(type)}
                className={`px-3 py-1 rounded-lg text-sm font-medium capitalize transition-colors ${
                  typeFilter === type
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {type}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <CalendarIcon className="w-4 h-4 text-gray-500" />
          <span className="text-sm font-medium text-gray-700">Period:</span>
          <div className="flex space-x-1">
            {(['all', 'week', 'month', 'year'] as const).map((period) => (
              <button
                key={period}
                onClick={() => setDateRange(period)}
                className={`px-3 py-1 rounded-lg text-sm font-medium capitalize transition-colors ${
                  dateRange === period
                    ? 'bg-purple-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {period}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Transactions List */}
      <div className="bg-white rounded-lg shadow-sm border">
        <div className="p-6 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">Recent Transactions</h3>
        </div>
        
        <div className="overflow-x-auto">
          {filteredTransactions.length > 0 ? (
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Date
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Category
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Description
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Amount
                  </th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredTransactions.slice(0, 20).map((transaction) => {
                  const isDeleting = deletingTransactionId === transaction._id
                  
                  return (
                    <tr key={transaction._id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {new Date(transaction.date).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center space-x-2">
                          <span className="text-lg">{getCategoryIcon(transaction.category)}</span>
                          <div>
                            <div className="text-sm font-medium text-gray-900">
                              {transaction.category}
                            </div>
                            <div className={`text-xs ${
                              transaction.type === 'income' ? 'text-green-600' : 'text-red-600'
                            }`}>
                              {transaction.type}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900 max-w-xs truncate">
                        {transaction.description || '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right">
                        <span className={`text-sm font-semibold ${
                          transaction.type === 'income' ? 'text-green-600' : 'text-red-600'
                        }`}>
                          {transaction.type === 'income' ? '+' : '-'}{formatCurrency(transaction.amount)}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-center">
                        <div className="relative">
                          <button
                            onClick={() => setActiveDropdown(activeDropdown === transaction._id ? null : transaction._id)}
                            className="p-1 hover:bg-gray-100 rounded-lg transition-colors"
                            disabled={isDeleting}
                          >
                            <MoreHorizontalIcon className="w-4 h-4 text-gray-500" />
                          </button>

                          {activeDropdown === transaction._id && (
                            <div className="absolute right-0 top-8 bg-white border border-gray-200 rounded-lg shadow-lg z-10 min-w-[120px]">
                              <button
                                onClick={() => {
                                  setEditingTransaction(transaction)
                                  setIsModalOpen(true)
                                  setActiveDropdown(null)
                                }}
                                className="flex items-center space-x-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 w-full text-left"
                              >
                                <EditIcon className="w-3 h-3" />
                                <span>Edit</span>
                              </button>
                              
                              <div className="border-t border-gray-100">
                                <button
                                  onClick={() => {
                                    handleDeleteTransaction(transaction._id)
                                    setActiveDropdown(null)
                                  }}
                                  className="flex items-center space-x-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 w-full text-left"
                                  disabled={isDeleting}
                                >
                                  <TrashIcon className="w-3 h-3" />
                                  <span>{isDeleting ? 'Deleting...' : 'Delete'}</span>
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          ) : (
            <div className="text-center py-12">
              <DollarSign className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No transactions found</h3>
              <p className="text-gray-600 mb-6">
                {typeFilter === 'all' && dateRange === 'all' 
                  ? "You haven't added any transactions yet."
                  : "No transactions match your current filters."
                }
              </p>
              <button
                onClick={() => {
                  setEditingTransaction(undefined)
                  setIsModalOpen(true)
                }}
                className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 flex items-center space-x-2 mx-auto transition-colors"
              >
                <PlusIcon className="w-4 h-4" />
                <span>Add Your First Transaction</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Transaction Modal */}
      <TransactionModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false)
          setEditingTransaction(undefined)
          setActiveDropdown(null)
        }}
        onSave={editingTransaction ? handleUpdateTransaction : handleCreateTransaction}
        transaction={editingTransaction}
        title={editingTransaction ? 'Edit Transaction' : 'Add Transaction'}
      />

      {/* Click outside to close dropdown */}
      {activeDropdown && (
        <div 
          className="fixed inset-0 z-5"
          onClick={() => setActiveDropdown(null)}
        />
      )}
    </div>
  )
}