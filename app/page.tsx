'use client'

import { useSession } from 'next-auth/react'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { 
  CalendarIcon, 
  CheckCircleIcon, 
  ClockIcon, 
  HeartIcon, 
  PlusIcon, 
  ArrowRightIcon,
  BriefcaseIcon,
  UserIcon,
  AlertCircleIcon,
  StickyNoteIcon,
  BookOpenIcon,
  Target,
  Flame,
  Circle,
  DollarSign,
  CreditCardIcon,
  MapPin
} from 'lucide-react'

interface Task {
  _id: string
  title: string
  description: string
  category: 'Personal' | 'Professional' | 'Love'
  priority: 'low' | 'medium' | 'high'
  status: 'todo' | 'in-progress' | 'completed'
  dueDate: string | null
  createdAt: string
  updatedAt: string
}

interface Note {
  _id: string
  title: string
  content: string
  category: 'Personal' | 'Professional' | 'Love'
  createdAt: string
  updatedAt: string
}

interface Habit {
  _id: string
  name: string
  description: string
  category: 'Personal' | 'Professional' | 'Love'
  color: string
  todayCompleted: boolean
  currentStreak: number
  longestStreak: number
  totalCompletions: number
}

interface Transaction {
  _id: string
  type: 'income' | 'expense'
  category: string
  amount: number
  description: string
  date: string
}

interface Event {
  _id: string
  title: string
  description: string
  category: 'Personal' | 'Professional' | 'Love'
  date: string
  time: string | null
  location: string
  allDay: boolean
}

interface LoveReminder {
  id: string
  title: string
  message: string
  type: 'anniversary' | 'date-idea' | 'gift-reminder' | 'milestone'
  daysUntil?: number
}

interface SharedPlan {
  _id: string
  title: string
  description: string
  type: 'date' | 'trip' | 'goal'
  date: string
  location: string
  budget: number | null
  priority: 'low' | 'medium' | 'high'
  partnerName: string
  status: 'planned' | 'in-progress' | 'completed' | 'cancelled'
  createdAt: string
  updatedAt: string
}

export default function DashboardPage() {
  const { data: session, status } = useSession()
  const [currentTime, setCurrentTime] = useState(new Date())
  const [tasks, setTasks] = useState<Task[]>([])
  const [notes, setNotes] = useState<Note[]>([])
  const [habits, setHabits] = useState<Habit[]>([])
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [events, setEvents] = useState<Event[]>([])
  const [sharedPlans, setSharedPlans] = useState<SharedPlan[]>([])
  const [loading, setLoading] = useState(true)

  // Sample love reminders - these can be converted to API calls later
  const [loveReminders] = useState<LoveReminder[]>([
    {
      id: '1',
      title: 'Anniversary Reminder',
      message: 'Your 2-year anniversary is coming up!',
      type: 'anniversary',
      daysUntil: 3
    },
    {
      id: '2',
      title: 'Date Night Idea',
      message: 'Try a cooking class together this weekend',
      type: 'date-idea'
    }
  ])

  // Fetch all data
  const fetchTasks = async () => {
    try {
      const response = await fetch('/api/tasks')
      if (response.ok) {
        const data = await response.json()
        setTasks(data)
      }
    } catch (error) {
      console.error('Error fetching tasks:', error)
    }
  }

  const fetchNotes = async () => {
    try {
      const response = await fetch('/api/notes')
      if (response.ok) {
        const data = await response.json()
        setNotes(data)
      }
    } catch (error) {
      console.error('Error fetching notes:', error)
    }
  }

  const fetchHabits = async () => {
    try {
      const response = await fetch('/api/habits')
      if (response.ok) {
        const data = await response.json()
        setHabits(data)
      }
    } catch (error) {
      console.error('Error fetching habits:', error)
    }
  }

  const fetchTransactions = async () => {
    try {
      const response = await fetch('/api/finance')
      if (response.ok) {
        const data = await response.json()
        setTransactions(data)
      }
    } catch (error) {
      console.error('Error fetching transactions:', error)
    }
  }

  const fetchEvents = async () => {
    try {
      const response = await fetch('/api/events')
      if (response.ok) {
        const data = await response.json()
        setEvents(data)
      }
    } catch (error) {
      console.error('Error fetching events:', error)
    }
  }

  const fetchSharedPlans = async () => {
    try {
      const response = await fetch('/api/shared-plans')
      if (response.ok) {
        const data = await response.json()
        setSharedPlans(data)
      }
    } catch (error) {
      console.error('Error fetching shared plans:', error)
    }
  }

  // Toggle habit completion
  const handleToggleHabit = async (habitId: string, currentStatus: boolean) => {
    try {
      const today = new Date().toISOString().split('T')[0]
      const response = await fetch('/api/habits/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          habitId,
          date: today,
          completed: !currentStatus
        }),
      })

      if (response.ok) {
        // Update habit in state immediately
        setHabits(prev => prev.map(habit => {
          if (habit._id === habitId) {
            return { ...habit, todayCompleted: !currentStatus }
          }
          return habit
        }))
      }
    } catch (error) {
      console.error('Error toggling habit:', error)
    }
  }

  useEffect(() => {
    const loadData = async () => {
      if (session) {
        await Promise.all([
          fetchTasks(), 
          fetchNotes(), 
          fetchHabits(), 
          fetchTransactions(),
          fetchEvents(),
          fetchSharedPlans()
        ])
      }
      setLoading(false)
    }
    loadData()
  }, [session])

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date())
    }, 1000)
    return () => clearInterval(timer)
  }, [])

  // Get today's tasks
  const todaysTasks = tasks.filter(task => {
    if (!task.dueDate) return false
    const taskDate = new Date(task.dueDate).toDateString()
    const today = new Date().toDateString()
    return taskDate === today
  })

  // Get recent notes (last 7 days)
  const recentNotes = notes.filter(note => {
    const noteDate = new Date(note.updatedAt)
    const sevenDaysAgo = new Date()
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)
    return noteDate >= sevenDaysAgo
  }).slice(0, 2)

  // Get today's habits
  const todaysHabits = habits.slice(0, 3) // Show top 3 habits

  // Get recent shared plans (next 30 days or recent activity)
  const recentSharedPlans = sharedPlans.filter(plan => {
    if (plan.status === 'completed' || plan.status === 'cancelled') {
      // Show recently completed/cancelled plans (last 7 days)
      const planDate = new Date(plan.updatedAt)
      const sevenDaysAgo = new Date()
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)
      return planDate >= sevenDaysAgo
    } else {
      // Show upcoming or in-progress plans (next 30 days)
      const planDate = new Date(plan.date)
      const today = new Date()
      const thirtyDaysFromNow = new Date()
      thirtyDaysFromNow.setDate(today.getDate() + 30)
      return planDate >= today && planDate <= thirtyDaysFromNow
    }
  })
  .sort((a, b) => {
    // Sort by date, then by priority
    const dateCompare = new Date(a.date).getTime() - new Date(b.date).getTime()
    if (dateCompare !== 0) return dateCompare
    
    const priorityOrder = { high: 3, medium: 2, low: 1 }
    return priorityOrder[b.priority] - priorityOrder[a.priority]
  })
  .slice(0, 3)

  // Get upcoming events (next 7 days)
  const upcomingEvents = events.filter(event => {
    const eventDate = new Date(event.date)
    const today = new Date()
    const sevenDaysFromNow = new Date()
    sevenDaysFromNow.setDate(today.getDate() + 7)
    
    return eventDate >= today && eventDate <= sevenDaysFromNow
  })
  .sort((a, b) => {
    // Sort by date first, then by time
    const dateCompare = new Date(a.date).getTime() - new Date(b.date).getTime()
    if (dateCompare !== 0) return dateCompare
    
    // All-day events first, then by time
    if (a.allDay && !b.allDay) return -1
    if (!a.allDay && b.allDay) return 1
    if (a.allDay && b.allDay) return 0
    if (!a.time || !b.time) return 0
    return a.time.localeCompare(b.time)
  })
  .slice(0, 3)

  // Calculate financial summary
  const financialSummary = () => {
    const income = transactions
      .filter(t => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0)
    
    const expenses = transactions
      .filter(t => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0)

    // Get recent transactions (last 7 days)
    const sevenDaysAgo = new Date()
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)
    
    const recentTransactions = transactions
      .filter(t => new Date(t.date) >= sevenDaysAgo)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 3)

    return {
      totalIncome: income,
      totalExpenses: expenses,
      balance: income - expenses,
      recentTransactions
    }
  }

  // Calculate time remaining for tasks
  const getTimeRemaining = (dueDate: string | null) => {
    if (!dueDate) return null
    
    const due = new Date(dueDate)
    const now = new Date()
    const diffMs = due.getTime() - now.getTime()
    
    if (diffMs < 0) return 'Overdue'
    
    const diffHours = Math.ceil(diffMs / (1000 * 60 * 60))
    
    if (diffHours < 24) {
      return `${diffHours}h remaining`
    } else {
      const diffDays = Math.ceil(diffHours / 24)
      return `${diffDays}d remaining`
    }
  }

  const truncateContent = (content: string, maxLength: number = 60) => {
    if (content.length <= maxLength) return content
    return content.substring(0, maxLength) + '...'
  }

  const getWordCount = (content: string) => {
    return content.trim().split(/\s+/).filter(word => word.length > 0).length
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount)
  }

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'Personal':
        return {
          bg: 'bg-emerald-50',
          border: 'border-emerald-300',
          text: 'text-emerald-900',
          icon: 'text-emerald-700',
          accent: 'bg-emerald-600',
          hover: 'hover:bg-emerald-100'
        }
      case 'Professional':
        return {
          bg: 'bg-blue-50',
          border: 'border-blue-300',
          text: 'text-blue-900',
          icon: 'text-blue-700',
          accent: 'bg-blue-600',
          hover: 'hover:bg-blue-100'
        }
      case 'Love':
        return {
          bg: 'bg-rose-50',
          border: 'border-rose-300',
          text: 'text-rose-900',
          icon: 'text-rose-700',
          accent: 'bg-rose-600',
          hover: 'hover:bg-rose-100'
        }
      default:
        return {
          bg: 'bg-slate-50',
          border: 'border-slate-300',
          text: 'text-slate-900',
          icon: 'text-slate-700',
          accent: 'bg-slate-600',
          hover: 'hover:bg-slate-100'
        }
    }
  }

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'Personal':
        return <UserIcon className="w-4 h-4" />
      case 'Professional':
        return <BriefcaseIcon className="w-4 h-4" />
      case 'Love':
        return <HeartIcon className="w-4 h-4" />
      default:
        return <UserIcon className="w-4 h-4" />
    }
  }

  const getTransactionIcon = (category: string) => {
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

  const formatTime = (time: string | null) => {
    if (!time) return ''
    const [hours, minutes] = time.split(':')
    const hour = parseInt(hours, 10)
    const ampm = hour >= 12 ? 'PM' : 'AM'
    const displayHour = hour % 12 || 12
    return `${displayHour}:${minutes} ${ampm}`
  }

  const formatEventDate = (dateString: string) => {
    const date = new Date(dateString)
    const today = new Date()
    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)
    
    if (date.toDateString() === today.toDateString()) {
      return 'Today'
    } else if (date.toDateString() === tomorrow.toDateString()) {
      return 'Tomorrow'
    } else {
      return date.toLocaleDateString('en-US', { 
        weekday: 'short',
        month: 'short',
        day: 'numeric'
      })
    }
  }

  const getPlanTypeIcon = (type: string) => {
    switch (type) {
      case 'date':
        return '💕'
      case 'trip':
        return '✈️'
      case 'goal':
        return '🎯'
      default:
        return '📝'
    }
  }

  const getPlanStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-800'
      case 'in-progress':
        return 'bg-blue-100 text-blue-800'
      case 'cancelled':
        return 'bg-red-100 text-red-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high':
        return 'text-red-600'
      case 'medium':
        return 'text-yellow-600'
      case 'low':
        return 'text-green-600'
      default:
        return 'text-gray-600'
    }
  }

  if (status === 'loading' || loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50" role="status" aria-label="Loading dashboard">
        <div className="bg-white p-8 rounded-2xl shadow-lg">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-200 border-t-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-700 font-medium text-lg">Loading your dashboard...</p>
          <p className="text-gray-500 text-sm mt-2">Just a moment while we gather your data</p>
        </div>
      </div>
    )
  }

  if (!session) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
        <div className="text-center max-w-2xl mx-auto">
          <div className="w-24 h-24 bg-gradient-to-r from-blue-600 via-blue-700 to-purple-700 rounded-3xl flex items-center justify-center mx-auto mb-8 shadow-lg">
            <span className="text-white font-bold text-3xl">LOS</span>
          </div>
          <h1 className="text-4xl lg:text-5xl font-bold text-gray-900 mb-6 leading-tight">
            Welcome to LifeOS
          </h1>
          <p className="text-gray-600 mb-12 text-xl leading-relaxed">
            Your personal operating system for managing life, work, and love.<br/>
            <span className="text-gray-500 text-lg">Stay organized, build habits, and track your journey to success.</span>
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              href="/auth/login"
              className="inline-flex items-center justify-center px-8 py-4 border border-transparent text-lg font-semibold rounded-xl text-white bg-blue-600 hover:bg-blue-700 shadow-lg hover:shadow-xl transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
            >
              Sign In
            </Link>
            <Link
              href="/auth/register"
              className="inline-flex items-center justify-center px-8 py-4 border border-gray-300 text-lg font-semibold rounded-xl text-gray-700 bg-white hover:bg-gray-50 shadow-lg hover:shadow-xl transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2"
            >
              Get Started
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const financial = financialSummary()

  return (
    <div className="space-y-8">
      {/* Header */}
      <header 
        className="bg-gradient-to-r from-blue-600 via-blue-700 to-purple-700 rounded-2xl p-8 text-white shadow-lg"
        role="banner"
        aria-label="Dashboard header"
      >
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <h1 className="text-3xl lg:text-4xl font-bold leading-tight">
              Good {currentTime.getHours() < 12 ? 'Morning' : currentTime.getHours() < 18 ? 'Afternoon' : 'Evening'}, {session.user?.name?.split(' ')[0]}! 👋
            </h1>
            <p className="text-blue-100 text-lg font-medium">
              {currentTime.toLocaleDateString('en-US', { 
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric'
              })}
            </p>
          </div>
          <div className="mt-6 lg:mt-0 lg:text-right">
            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 border border-white/20">
              <div className="text-3xl font-bold mb-1" aria-label={`Current time: ${currentTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`}>
                {currentTime.toLocaleTimeString('en-US', { 
                  hour: '2-digit',
                  minute: '2-digit'
                })}
              </div>
              <div className="text-blue-100 text-sm font-medium">
                {Intl.DateTimeFormat().resolvedOptions().timeZone}
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Quick Stats */}
      <section aria-label="Overview statistics" className="space-y-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">Dashboard Overview</h2>
        
        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-6">
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 hover:shadow-md transition-all duration-200" role="region" aria-label="Financial balance">
            <div className="flex items-center justify-between mb-3">
              <div className="p-2 bg-green-100 rounded-lg">
                <DollarSign className="w-6 h-6 text-green-700" aria-hidden="true" />
              </div>
              <div className={`px-2 py-1 rounded-full text-xs font-medium ${
                financial.balance >= 0 ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
              }`}>
                {financial.balance >= 0 ? 'Positive' : 'Deficit'}
              </div>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-600 mb-1">Balance</p>
              <p className={`text-2xl font-bold ${
                financial.balance >= 0 ? 'text-green-700' : 'text-red-700'
              }`} aria-label={`Current balance: ${formatCurrency(financial.balance)}`}>
                {formatCurrency(financial.balance)}
              </p>
            </div>
          </div>

          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 hover:shadow-md transition-all duration-200" role="region" aria-label="Total tasks">
            <div className="flex items-center justify-between mb-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <CheckCircleIcon className="w-6 h-6 text-blue-700" aria-hidden="true" />
              </div>
              <div className="px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                Active
              </div>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-600 mb-1">Tasks</p>
              <p className="text-2xl font-bold text-blue-700" aria-label={`${tasks.length} total tasks`}>
                {tasks.length}
              </p>
            </div>
          </div>

          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 hover:shadow-md transition-all duration-200" role="region" aria-label="Total habits">
            <div className="flex items-center justify-between mb-3">
              <div className="p-2 bg-orange-100 rounded-lg">
                <Target className="w-6 h-6 text-orange-700" aria-hidden="true" />
              </div>
              <div className="px-2 py-1 rounded-full text-xs font-medium bg-orange-100 text-orange-800">
                Tracking
              </div>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-600 mb-1">Habits</p>
              <p className="text-2xl font-bold text-orange-700" aria-label={`${habits.length} total habits`}>
                {habits.length}
              </p>
            </div>
          </div>

          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 hover:shadow-md transition-all duration-200" role="region" aria-label="Total notes">
            <div className="flex items-center justify-between mb-3">
              <div className="p-2 bg-purple-100 rounded-lg">
                <StickyNoteIcon className="w-6 h-6 text-purple-700" aria-hidden="true" />
              </div>
              <div className="px-2 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
                Saved
              </div>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-600 mb-1">Notes</p>
              <p className="text-2xl font-bold text-purple-700" aria-label={`${notes.length} total notes`}>
                {notes.length}
              </p>
            </div>
          </div>

          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 hover:shadow-md transition-all duration-200" role="region" aria-label="Total events">
            <div className="flex items-center justify-between mb-3">
              <div className="p-2 bg-teal-100 rounded-lg">
                <CalendarIcon className="w-6 h-6 text-teal-700" aria-hidden="true" />
              </div>
              <div className="px-2 py-1 rounded-full text-xs font-medium bg-teal-100 text-teal-800">
                Scheduled
              </div>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-600 mb-1">Events</p>
              <p className="text-2xl font-bold text-teal-700" aria-label={`${events.length} total events`}>
                {events.length}
              </p>
            </div>
          </div>

          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 hover:shadow-md transition-all duration-200" role="region" aria-label="Total transactions">
            <div className="flex items-center justify-between mb-3">
              <div className="p-2 bg-indigo-100 rounded-lg">
                <CreditCardIcon className="w-6 h-6 text-indigo-700" aria-hidden="true" />
              </div>
              <div className="px-2 py-1 rounded-full text-xs font-medium bg-indigo-100 text-indigo-800">
                Recorded
              </div>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-600 mb-1">Transactions</p>
              <p className="text-2xl font-bold text-indigo-700" aria-label={`${transactions.length} total transactions`}>
                {transactions.length}
              </p>
            </div>
          </div>

          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 hover:shadow-md transition-all duration-200" role="region" aria-label="Total shared plans">
            <div className="flex items-center justify-between mb-3">
              <div className="p-2 bg-pink-100 rounded-lg">
                <HeartIcon className="w-6 h-6 text-pink-700" aria-hidden="true" />
              </div>
              <div className="px-2 py-1 rounded-full text-xs font-medium bg-pink-100 text-pink-800">
                Shared
              </div>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-600 mb-1">Plans</p>
              <p className="text-2xl font-bold text-pink-700" aria-label={`${sharedPlans.length} total shared plans`}>
                {sharedPlans.length}
              </p>
            </div>
          </div>
        </div>
      </section>

      <section aria-label="Dashboard content sections" className="space-y-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">Activity Overview</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-4 gap-6">
          {/* Today's Tasks */}
          <div>
            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 h-full hover:shadow-md transition-all duration-200">
              <div className="p-6 border-b border-gray-100">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="p-2 bg-blue-100 rounded-lg">
                      <CheckCircleIcon className="w-5 h-5 text-blue-700" />
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900">Today&apos;s Tasks</h3>
                  </div>
                  <Link
                    href="/tasks"
                    className="p-2 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                    aria-label="View all tasks"
                  >
                    <ArrowRightIcon className="w-4 h-4" />
                  </Link>
                </div>
              </div>
              <div className="p-6">
                <div className="space-y-4">
                  {todaysTasks.length > 0 ? (
                    todaysTasks.slice(0, 3).map((task) => {
                      const colors = getCategoryColor(task.category)
                      const timeRemaining = getTimeRemaining(task.dueDate)
                      
                      return (
                        <div key={task._id} className={`p-4 rounded-xl border-l-4 ${colors.bg} ${colors.border} ${colors.hover} transition-colors`}>
                          <div className="flex items-center space-x-2 mb-2">
                            <span className={colors.icon}>{getCategoryIcon(task.category)}</span>
                            <span className={`text-xs px-3 py-1 rounded-full font-medium ${colors.text} bg-white/70`}>
                              {task.category}
                            </span>
                          </div>
                          <h4 className={`font-semibold text-sm leading-relaxed ${task.status === 'completed' ? 'line-through text-gray-500' : 'text-gray-900'}`}>
                            {task.title}
                          </h4>
                          {timeRemaining && task.status !== 'completed' && (
                            <div className="flex items-center space-x-1 mt-2">
                              <ClockIcon className="w-3 h-3 text-gray-400" />
                              <span className={`text-xs font-medium ${timeRemaining === 'Overdue' ? 'text-red-600' : 'text-gray-600'}`}>
                                {timeRemaining}
                              </span>
                            </div>
                          )}
                        </div>
                      )
                    })
                  ) : (
                    <div className="text-center py-8">
                      <CheckCircleIcon className="w-8 h-8 text-gray-300 mx-auto mb-3" />
                      <p className="text-gray-500 font-medium">No tasks due today!</p>
                      <p className="text-gray-400 text-sm mt-1">You&apos;re all caught up</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Today's Habits */}
          <div>
            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 h-full hover:shadow-md transition-all duration-200">
              <div className="p-6 border-b border-gray-100">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="p-2 bg-orange-100 rounded-lg">
                      <Target className="w-5 h-5 text-orange-700" />
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900">Today&apos;s Habits</h3>
                  </div>
                  <Link
                    href="/habits"
                    className="p-2 text-orange-600 hover:text-orange-800 hover:bg-orange-50 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-orange-500 focus:ring-offset-2"
                    aria-label="View all habits"
                  >
                    <ArrowRightIcon className="w-4 h-4" />
                  </Link>
                </div>
              </div>
              <div className="p-6">
                <div className="space-y-4">
                  {todaysHabits.length > 0 ? (
                    todaysHabits.map((habit) => (
                      <div key={habit._id} className="flex items-center justify-between p-4 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors">
                        <div className="flex items-center space-x-3">
                          <div 
                            className="w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-sm shadow-sm"
                            style={{ backgroundColor: habit.color }}
                          >
                            {habit.name.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <h4 className="font-semibold text-sm text-gray-900">{habit.name}</h4>
                            <div className="flex items-center space-x-3 text-xs text-gray-600 mt-1">
                              <span className="flex items-center space-x-1">
                                <Flame className="w-3 h-3 text-orange-500" />
                                <span className="font-medium">{habit.currentStreak} day streak</span>
                              </span>
                            </div>
                          </div>
                        </div>
                        <button
                          onClick={() => handleToggleHabit(habit._id, habit.todayCompleted)}
                          className={`p-2 rounded-full transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 ${
                            habit.todayCompleted
                              ? 'bg-green-100 text-green-700 focus:ring-green-500 hover:bg-green-200'
                              : 'bg-gray-200 text-gray-500 hover:bg-green-100 hover:text-green-600 focus:ring-green-500'
                          }`}
                          aria-label={`${habit.todayCompleted ? 'Mark as incomplete' : 'Mark as complete'} for ${habit.name}`}
                        >
                          {habit.todayCompleted ? (
                            <CheckCircleIcon className="w-5 h-5" />
                          ) : (
                            <Circle className="w-5 h-5" />
                          )}
                        </button>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-8">
                      <Target className="w-8 h-8 text-gray-300 mx-auto mb-3" />
                      <p className="text-gray-500 font-medium">No habits yet</p>
                      <p className="text-gray-400 text-sm mt-1">Start building good habits</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Recent Notes */}
          <div>
            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 h-full hover:shadow-md transition-all duration-200">
              <div className="p-6 border-b border-gray-100">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="p-2 bg-purple-100 rounded-lg">
                      <BookOpenIcon className="w-5 h-5 text-purple-700" />
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900">Recent Notes</h3>
                  </div>
                  <Link
                    href="/notes"
                    className="p-2 text-purple-600 hover:text-purple-800 hover:bg-purple-50 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2"
                    aria-label="View all notes"
                  >
                    <ArrowRightIcon className="w-4 h-4" />
                  </Link>
                </div>
              </div>
              <div className="p-6">
                <div className="space-y-4">
                  {recentNotes.length > 0 ? (
                    recentNotes.map((note) => {
                      const colors = getCategoryColor(note.category)
                      const wordCount = getWordCount(note.content)
                      
                      return (
                        <div key={note._id} className={`p-4 rounded-xl border-l-4 ${colors.bg} ${colors.border} ${colors.hover} transition-colors`}>
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center space-x-2">
                              <span className={colors.icon}>{getCategoryIcon(note.category)}</span>
                              <span className={`text-xs px-3 py-1 rounded-full font-medium ${colors.text} bg-white/70`}>
                                {note.category}
                              </span>
                            </div>
                          </div>
                          <h4 className="font-semibold text-sm text-gray-900 mb-2">{note.title}</h4>
                          <p className="text-sm text-gray-600 line-clamp-2 leading-relaxed">
                            {truncateContent(note.content, 60)}
                          </p>
                          <div className="text-xs text-gray-500 mt-2 font-medium">
                            {wordCount} words
                          </div>
                        </div>
                      )
                    })
                  ) : (
                    <div className="text-center py-8">
                      <StickyNoteIcon className="w-8 h-8 text-gray-300 mx-auto mb-3" />
                      <p className="text-gray-500 font-medium">No recent notes</p>
                      <p className="text-gray-400 text-sm mt-1">Start capturing your thoughts</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Upcoming Events */}
          <div>
            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 h-full hover:shadow-md transition-all duration-200">
              <div className="p-6 border-b border-gray-100">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="p-2 bg-teal-100 rounded-lg">
                      <CalendarIcon className="w-5 h-5 text-teal-700" />
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900">Upcoming Events</h3>
                  </div>
                  <Link
                    href="/calendar"
                    className="p-2 text-teal-600 hover:text-teal-800 hover:bg-teal-50 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2"
                    aria-label="View calendar"
                  >
                    <ArrowRightIcon className="w-4 h-4" />
                  </Link>
                </div>
              </div>
              <div className="p-6">
                <div className="space-y-4">
                  {upcomingEvents.length > 0 ? (
                    upcomingEvents.map((event) => {
                      const colors = getCategoryColor(event.category)
                      
                      return (
                        <div key={event._id} className={`p-4 rounded-xl border-l-4 ${colors.bg} ${colors.border} ${colors.hover} transition-colors`}>
                          <div className="flex items-center space-x-2 mb-2">
                            <span className={colors.icon}>{getCategoryIcon(event.category)}</span>
                            <span className={`text-xs px-3 py-1 rounded-full font-medium ${colors.text} bg-white/70`}>
                              {event.category}
                            </span>
                          </div>
                          <h4 className="font-semibold text-sm text-gray-900 mb-3">{event.title}</h4>
                          <div className="space-y-2">
                            <div className="flex items-center space-x-2">
                              <CalendarIcon className="w-3 h-3 text-gray-500" />
                              <span className="text-sm text-gray-700 font-medium">
                                {formatEventDate(event.date)}
                              </span>
                            </div>
                            {!event.allDay && event.time && (
                              <div className="flex items-center space-x-2">
                                <ClockIcon className="w-3 h-3 text-gray-500" />
                                <span className="text-sm text-gray-600">
                                  {formatTime(event.time)}
                                </span>
                              </div>
                            )}
                            {event.allDay && (
                              <div className="flex items-center space-x-2">
                                <ClockIcon className="w-3 h-3 text-gray-500" />
                                <span className="text-sm text-gray-600 font-medium">All Day</span>
                              </div>
                            )}
                            {event.location && (
                              <div className="flex items-center space-x-2">
                                <MapPin className="w-3 h-3 text-gray-500" />
                                <span className="text-sm text-gray-600 truncate">
                                  {event.location}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      )
                    })
                  ) : (
                    <div className="text-center py-8">
                      <CalendarIcon className="w-8 h-8 text-gray-300 mx-auto mb-3" />
                      <p className="text-gray-500 font-medium">No upcoming events</p>
                      <p className="text-gray-400 text-sm mt-1">Schedule your activities</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Recent Transactions */}
          <div>
            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 h-full hover:shadow-md transition-all duration-200">
              <div className="p-6 border-b border-gray-100">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="p-2 bg-indigo-100 rounded-lg">
                      <CreditCardIcon className="w-5 h-5 text-indigo-700" />
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900">Recent Transactions</h3>
                  </div>
                  <Link
                    href="/finance"
                    className="p-2 text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
                    aria-label="View all transactions"
                  >
                    <ArrowRightIcon className="w-4 h-4" />
                  </Link>
                </div>
              </div>
              <div className="p-6">
                <div className="space-y-4">
                  {financial.recentTransactions.length > 0 ? (
                    financial.recentTransactions.map((transaction) => (
                      <div key={transaction._id} className="flex items-center justify-between p-4 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors">
                        <div className="flex items-center space-x-3">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg shadow-sm ${
                            transaction.type === 'income' ? 'bg-green-100' : 'bg-red-100'
                          }`}>
                            {getTransactionIcon(transaction.category)}
                          </div>
                          <div>
                            <h4 className="font-semibold text-sm text-gray-900">{transaction.category}</h4>
                            <p className="text-xs text-gray-600 font-medium">
                              {new Date(transaction.date).toLocaleDateString('en-US', { 
                                month: 'short', 
                                day: 'numeric' 
                              })}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <span className={`text-sm font-bold ${
                            transaction.type === 'income' ? 'text-green-700' : 'text-red-700'
                          }`}>
                            {transaction.type === 'income' ? '+' : '-'}{formatCurrency(transaction.amount)}
                          </span>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-8">
                      <DollarSign className="w-8 h-8 text-gray-300 mx-auto mb-3" />
                      <p className="text-gray-500 font-medium">No transactions yet</p>
                      <p className="text-gray-400 text-sm mt-1">Start tracking your finances</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Love Reminders */}
          <div>
            <div className="bg-gradient-to-br from-rose-50 to-pink-50 rounded-2xl shadow-sm border border-rose-200 h-full hover:shadow-md transition-all duration-200">
              <div className="p-6 border-b border-rose-200">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="p-2 bg-rose-100 rounded-lg">
                      <HeartIcon className="w-5 h-5 text-rose-700" />
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900">Love Reminders</h3>
                  </div>
                  <button 
                    className="p-2 text-rose-600 hover:text-rose-800 hover:bg-rose-100 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-rose-500 focus:ring-offset-2"
                    aria-label="Add love reminder"
                  >
                    <PlusIcon className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="p-6">
                <div className="space-y-4">
                  {loveReminders.map((reminder) => (
                    <div key={reminder.id} className="p-4 bg-white rounded-xl border border-rose-100 hover:border-rose-200 transition-colors">
                      <div className="flex items-start space-x-3">
                        <HeartIcon className="w-5 h-5 text-rose-600 mt-0.5 flex-shrink-0" />
                        <div className="flex-1">
                          <h4 className="font-semibold text-gray-900 text-sm mb-1">{reminder.title}</h4>
                          <p className="text-sm text-gray-700 leading-relaxed mb-2">{reminder.message}</p>
                          {reminder.daysUntil !== undefined && (
                            <div className="flex items-center space-x-1">
                              <AlertCircleIcon className="w-3 h-3 text-rose-500" />
                              <span className="text-xs text-rose-700 font-bold">
                                {reminder.daysUntil === 0 ? 'Today!' : `${reminder.daysUntil} days to go`}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Shared Plans */}
          <div>
            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 h-full hover:shadow-md transition-all duration-200">
              <div className="p-6 border-b border-gray-100">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="p-2 bg-pink-100 rounded-lg">
                      <HeartIcon className="w-5 h-5 text-pink-700" />
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900">Shared Plans</h3>
                  </div>
                  <Link
                    href="/shared-planner"
                    className="p-2 text-pink-600 hover:text-pink-800 hover:bg-pink-50 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-pink-500 focus:ring-offset-2"
                    aria-label="View all shared plans"
                  >
                    <ArrowRightIcon className="w-4 h-4" />
                  </Link>
                </div>
              </div>
              <div className="p-6">
                <div className="space-y-4">
                  {recentSharedPlans.length > 0 ? (
                    recentSharedPlans.map((plan) => (
                      <div key={plan._id} className="p-4 bg-gradient-to-r from-pink-50 to-rose-50 rounded-xl border border-pink-100 hover:border-pink-200 transition-colors">
                        <div className="flex items-start space-x-3">
                          <div className="text-lg mt-0.5 flex-shrink-0">
                            {getPlanTypeIcon(plan.type)}
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center justify-between mb-2">
                              <h4 className="font-semibold text-gray-900 text-sm">{plan.title}</h4>
                              <span className={`text-xs px-2 py-1 rounded-full font-medium ${getPlanStatusColor(plan.status)}`}>
                                {plan.status}
                              </span>
                            </div>
                            <div className="space-y-1">
                              <div className="flex items-center space-x-2">
                                <CalendarIcon className="w-3 h-3 text-gray-500" />
                                <span className="text-sm text-gray-700 font-medium">
                                  {formatEventDate(plan.date)}
                                </span>
                                <span className={`text-xs font-medium ${getPriorityColor(plan.priority)}`}>
                                  {plan.priority}
                                </span>
                              </div>
                              {plan.partnerName && (
                                <div className="flex items-center space-x-2">
                                  <UserIcon className="w-3 h-3 text-gray-500" />
                                  <span className="text-sm text-gray-600">
                                    with {plan.partnerName}
                                  </span>
                                </div>
                              )}
                              {plan.location && (
                                <div className="flex items-center space-x-2">
                                  <MapPin className="w-3 h-3 text-gray-500" />
                                  <span className="text-sm text-gray-600 truncate">
                                    {plan.location}
                                  </span>
                                </div>
                              )}
                              {plan.budget && (
                                <div className="flex items-center space-x-2">
                                  <DollarSign className="w-3 h-3 text-gray-500" />
                                  <span className="text-sm text-gray-600">
                                    {formatCurrency(plan.budget)}
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-8">
                      <HeartIcon className="w-8 h-8 text-gray-300 mx-auto mb-3" />
                      <p className="text-gray-500 font-medium">No shared plans yet</p>
                      <p className="text-gray-400 text-sm mt-1">Start planning together</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Quick Actions */}
      <section aria-label="Quick actions" className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8 hover:shadow-md transition-all duration-200">
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-2xl font-bold text-gray-900">Quick Actions</h2>
          <div className="text-sm text-gray-500 font-medium">
            Start something new
          </div>
        </div>
        
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-6">
          <Link
            href="/tasks"
            className="group flex flex-col items-center justify-center p-6 bg-blue-50 hover:bg-blue-100 rounded-xl transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 hover:scale-105"
            aria-label="Add new task"
          >
            <div className="p-3 bg-blue-100 group-hover:bg-blue-200 rounded-xl mb-3 transition-colors">
              <PlusIcon className="w-6 h-6 text-blue-700" />
            </div>
            <span className="text-sm font-semibold text-blue-900 group-hover:text-blue-800">Add Task</span>
            <span className="text-xs text-blue-600 mt-1">Create a new task</span>
          </Link>
          
          <Link
            href="/notes"
            className="group flex flex-col items-center justify-center p-6 bg-purple-50 hover:bg-purple-100 rounded-xl transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 hover:scale-105"
            aria-label="Add new note"
          >
            <div className="p-3 bg-purple-100 group-hover:bg-purple-200 rounded-xl mb-3 transition-colors">
              <PlusIcon className="w-6 h-6 text-purple-700" />
            </div>
            <span className="text-sm font-semibold text-purple-900 group-hover:text-purple-800">Add Note</span>
            <span className="text-xs text-purple-600 mt-1">Capture thoughts</span>
          </Link>

          <Link
            href="/habits"
            className="group flex flex-col items-center justify-center p-6 bg-orange-50 hover:bg-orange-100 rounded-xl transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:ring-offset-2 hover:scale-105"
            aria-label="Add new habit"
          >
            <div className="p-3 bg-orange-100 group-hover:bg-orange-200 rounded-xl mb-3 transition-colors">
              <PlusIcon className="w-6 h-6 text-orange-700" />
            </div>
            <span className="text-sm font-semibold text-orange-900 group-hover:text-orange-800">Add Habit</span>
            <span className="text-xs text-orange-600 mt-1">Build routines</span>
          </Link>

          <Link
            href="/finance"
            className="group flex flex-col items-center justify-center p-6 bg-indigo-50 hover:bg-indigo-100 rounded-xl transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 hover:scale-105"
            aria-label="Add new transaction"
          >
            <div className="p-3 bg-indigo-100 group-hover:bg-indigo-200 rounded-xl mb-3 transition-colors">
              <PlusIcon className="w-6 h-6 text-indigo-700" />
            </div>
            <span className="text-sm font-semibold text-indigo-900 group-hover:text-indigo-800">Add Transaction</span>
            <span className="text-xs text-indigo-600 mt-1">Track finances</span>
          </Link>

          <Link
            href="/calendar"
            className="group flex flex-col items-center justify-center p-6 bg-teal-50 hover:bg-teal-100 rounded-xl transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 hover:scale-105"
            aria-label="Add new event"
          >
            <div className="p-3 bg-teal-100 group-hover:bg-teal-200 rounded-xl mb-3 transition-colors">
              <PlusIcon className="w-6 h-6 text-teal-700" />
            </div>
            <span className="text-sm font-semibold text-teal-900 group-hover:text-teal-800">Add Event</span>
            <span className="text-xs text-teal-600 mt-1">Schedule time</span>
          </Link>

          <Link
            href="/shared-planner"
            className="group flex flex-col items-center justify-center p-6 bg-pink-50 hover:bg-pink-100 rounded-xl transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-pink-500 focus:ring-offset-2 hover:scale-105"
            aria-label="Add shared plan"
          >
            <div className="p-3 bg-pink-100 group-hover:bg-pink-200 rounded-xl mb-3 transition-colors">
              <PlusIcon className="w-6 h-6 text-pink-700" />
            </div>
            <span className="text-sm font-semibold text-pink-900 group-hover:text-pink-800">Shared Plan</span>
            <span className="text-xs text-pink-600 mt-1">Plan together</span>
          </Link>
          
          <button className="group flex flex-col items-center justify-center p-6 bg-rose-50 hover:bg-rose-100 rounded-xl transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-rose-500 focus:ring-offset-2 hover:scale-105">
            <div className="p-3 bg-rose-100 group-hover:bg-rose-200 rounded-xl mb-3 transition-colors">
              <HeartIcon className="w-6 h-6 text-rose-700" />
            </div>
            <span className="text-sm font-semibold text-rose-900 group-hover:text-rose-800">Love Note</span>
            <span className="text-xs text-rose-600 mt-1">Share feelings</span>
          </button>
        </div>
      </section>
    </div>
  )
}