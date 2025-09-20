'use client'

import { useSession } from 'next-auth/react'
import { useState, useEffect } from 'react'
import { 
  PlusIcon, 
  Target, 
  Flame,
  Trophy,
  CheckCircleIcon,
  Circle,
  MoreHorizontalIcon,
  EditIcon,
  TrashIcon,
  FilterIcon,
  TrendingUpIcon
} from 'lucide-react'
import HabitModal from '@/components/HabitModal'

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
  createdAt: string
  updatedAt: string
}

export default function HabitsPage() {
  const { data: session, status } = useSession()
  const [habits, setHabits] = useState<Habit[]>([])
  const [loading, setLoading] = useState(true)
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'Personal' | 'Professional' | 'Love'>('all')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingHabit, setEditingHabit] = useState<Habit | undefined>()
  const [deletingHabitId, setDeletingHabitId] = useState<string | null>(null)
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null)
  const [completingHabit, setCompletingHabit] = useState<string | null>(null)

  // Fetch habits from API
  const fetchHabits = async () => {
    try {
      const response = await fetch('/api/habits')
      if (response.ok) {
        const data = await response.json()
        setHabits(data)
      } else {
        console.error('Failed to fetch habits')
      }
    } catch (error) {
      console.error('Error fetching habits:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (session) {
      fetchHabits()
    }
  }, [session])

  // Create new habit
  const handleCreateHabit = async (habitData: Omit<Habit, '_id' | 'todayCompleted' | 'currentStreak' | 'longestStreak' | 'totalCompletions' | 'createdAt' | 'updatedAt'>) => {
    try {
      const response = await fetch('/api/habits', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(habitData),
      })

      if (response.ok) {
        await fetchHabits() // Refresh habits list
        setIsModalOpen(false)
      } else {
        throw new Error('Failed to create habit')
      }
    } catch (error) {
      console.error('Error creating habit:', error)
      throw error
    }
  }

  // Update habit
  const handleUpdateHabit = async (habitData: Omit<Habit, '_id' | 'todayCompleted' | 'currentStreak' | 'longestStreak' | 'totalCompletions' | 'createdAt' | 'updatedAt'>) => {
    if (!editingHabit) return

    try {
      const response = await fetch(`/api/habits/${editingHabit._id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(habitData),
      })

      if (response.ok) {
        await fetchHabits() // Refresh habits list
        setEditingHabit(undefined)
        setIsModalOpen(false)
      } else {
        throw new Error('Failed to update habit')
      }
    } catch (error) {
      console.error('Error updating habit:', error)
      throw error
    }
  }

  // Delete habit
  const handleDeleteHabit = async (habitId: string) => {
    setDeletingHabitId(habitId)
    try {
      const response = await fetch(`/api/habits/${habitId}`, {
        method: 'DELETE',
      })

      if (response.ok) {
        await fetchHabits() // Refresh habits list
      } else {
        throw new Error('Failed to delete habit')
      }
    } catch (error) {
      console.error('Error deleting habit:', error)
    } finally {
      setDeletingHabitId(null)
    }
  }

  // Toggle habit completion for today
  const handleToggleCompletion = async (habitId: string, currentStatus: boolean) => {
    setCompletingHabit(habitId)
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
        // Update the habit in state immediately for better UX
        setHabits(prev => prev.map(habit => {
          if (habit._id === habitId) {
            return {
              ...habit,
              todayCompleted: !currentStatus,
              // Optimistically update streak (will be corrected on next fetch)
              currentStreak: !currentStatus ? habit.currentStreak + 1 : Math.max(0, habit.currentStreak - 1)
            }
          }
          return habit
        }))
        
        // Refresh to get accurate streak data
        setTimeout(() => fetchHabits(), 500)
      } else {
        throw new Error('Failed to update habit completion')
      }
    } catch (error) {
      console.error('Error updating habit completion:', error)
    } finally {
      setCompletingHabit(null)
    }
  }

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'Personal':
        return {
          bg: 'bg-green-50',
          border: 'border-green-200',
          text: 'text-green-800',
          accent: 'border-l-green-500'
        }
      case 'Professional':
        return {
          bg: 'bg-blue-50',
          border: 'border-blue-200',
          text: 'text-blue-800',
          accent: 'border-l-blue-500'
        }
      case 'Love':
        return {
          bg: 'bg-pink-50',
          border: 'border-pink-200',
          text: 'text-pink-800',
          accent: 'border-l-pink-500'
        }
      default:
        return {
          bg: 'bg-gray-50',
          border: 'border-gray-200',
          text: 'text-gray-800',
          accent: 'border-l-gray-500'
        }
    }
  }

  const filteredHabits = habits.filter(habit => 
    categoryFilter === 'all' || habit.category === categoryFilter
  )

  const habitStats = {
    total: habits.length,
    completed: habits.filter(h => h.todayCompleted).length,
    activeStreaks: habits.filter(h => h.currentStreak > 0).length,
    longestStreak: Math.max(0, ...habits.map(h => h.longestStreak))
  }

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
        <Target className="w-16 h-16 text-gray-300 mx-auto mb-4" />
        <h2 className="text-xl font-semibold text-gray-900 mb-2">Sign in to track your habits</h2>
        <p className="text-gray-600">Please sign in to create and track your daily habits.</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Habit Tracker</h1>
          <p className="text-gray-600 mt-1">Build positive habits and track your progress</p>
        </div>
        <button 
          onClick={() => {
            setEditingHabit(undefined)
            setIsModalOpen(true)
          }}
          className="mt-4 sm:mt-0 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 flex items-center space-x-2 transition-colors"
        >
          <PlusIcon className="w-4 h-4" />
          <span>New Habit</span>
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-lg shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Habits</p>
              <p className="text-2xl font-bold text-gray-900">{habitStats.total}</p>
            </div>
            <Target className="w-8 h-8 text-gray-600" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-lg shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Today's Progress</p>
              <p className="text-2xl font-bold text-blue-600">
                {habitStats.total > 0 ? `${Math.round((habitStats.completed / habitStats.total) * 100)}%` : '0%'}
              </p>
            </div>
            <TrendingUpIcon className="w-8 h-8 text-blue-600" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-lg shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Active Streaks</p>
              <p className="text-2xl font-bold text-orange-600">{habitStats.activeStreaks}</p>
            </div>
            <Flame className="w-8 h-8 text-orange-600" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-lg shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Best Streak</p>
              <p className="text-2xl font-bold text-purple-600">{habitStats.longestStreak}</p>
            </div>
            <Trophy className="w-8 h-8 text-purple-600" />
          </div>
        </div>
      </div>

      {/* Category Filter */}
      <div className="flex items-center space-x-4">
        <FilterIcon className="w-4 h-4 text-gray-500" />
        <span className="text-sm font-medium text-gray-700">Category:</span>
        <div className="flex space-x-1">
          {(['all', 'Personal', 'Professional', 'Love'] as const).map((categoryOption) => (
            <button
              key={categoryOption}
              onClick={() => setCategoryFilter(categoryOption)}
              className={`px-3 py-1 rounded-lg text-sm font-medium transition-colors capitalize ${
                categoryFilter === categoryOption
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {categoryOption}
            </button>
          ))}
        </div>
      </div>

      {/* Habits Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredHabits.map((habit) => {
          const colors = getCategoryColor(habit.category)
          const isDeleting = deletingHabitId === habit._id
          const isCompleting = completingHabit === habit._id
          
          return (
            <div key={habit._id} className={`bg-white rounded-lg shadow-sm border-l-4 hover:shadow-md transition-all duration-200 group relative`} style={{ borderLeftColor: habit.color }}>
              <div className="p-5">
                {/* Habit Header */}
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center space-x-3">
                    <div 
                      className="w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-lg"
                      style={{ backgroundColor: habit.color }}
                    >
                      {habit.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900">{habit.name}</h3>
                      <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${colors.text} ${colors.bg}`}>
                        {habit.category}
                      </span>
                    </div>
                  </div>
                  
                  {/* Actions Dropdown */}
                  <div className="relative">
                    <button
                      onClick={() => setActiveDropdown(activeDropdown === habit._id ? null : habit._id)}
                      className="p-1 hover:bg-gray-100 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                      disabled={isDeleting}
                    >
                      <MoreHorizontalIcon className="w-4 h-4 text-gray-500" />
                    </button>

                    {activeDropdown === habit._id && (
                      <div className="absolute right-0 top-8 bg-white border border-gray-200 rounded-lg shadow-lg z-10 min-w-[120px]">
                        <button
                          onClick={() => {
                            setEditingHabit(habit)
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
                              handleDeleteHabit(habit._id)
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
                </div>

                {/* Description */}
                {habit.description && (
                  <p className="text-sm text-gray-600 mb-4">
                    {habit.description}
                  </p>
                )}

                {/* Streak Info */}
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center space-x-4">
                    <div className="text-center">
                      <div className="flex items-center space-x-1">
                        <Flame className="w-4 h-4 text-orange-500" />
                        <span className="font-bold text-lg text-gray-900">{habit.currentStreak}</span>
                      </div>
                      <span className="text-xs text-gray-500">Current</span>
                    </div>
                    
                    <div className="text-center">
                      <div className="flex items-center space-x-1">
                        <Trophy className="w-4 h-4 text-purple-500" />
                        <span className="font-bold text-lg text-gray-900">{habit.longestStreak}</span>
                      </div>
                      <span className="text-xs text-gray-500">Best</span>
                    </div>

                    <div className="text-center">
                      <div className="font-bold text-lg text-gray-900">{habit.totalCompletions}</div>
                      <span className="text-xs text-gray-500">Total</span>
                    </div>
                  </div>
                </div>

                {/* Today's Progress */}
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-700">Today</span>
                  <button
                    onClick={() => handleToggleCompletion(habit._id, habit.todayCompleted)}
                    disabled={isCompleting}
                    className={`p-2 rounded-full transition-all ${
                      habit.todayCompleted
                        ? 'bg-green-100 text-green-600 hover:bg-green-200'
                        : 'bg-gray-100 text-gray-400 hover:bg-green-100 hover:text-green-600'
                    } ${isCompleting ? 'animate-pulse' : ''}`}
                  >
                    {habit.todayCompleted ? (
                      <CheckCircleIcon className="w-6 h-6" />
                    ) : (
                      <Circle className="w-6 h-6" />
                    )}
                  </button>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Empty State */}
      {filteredHabits.length === 0 && !loading && (
        <div className="text-center py-12">
          {categoryFilter === 'all' ? (
            <>
              <Target className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No habits yet</h3>
              <p className="text-gray-600 mb-6">Start building positive habits today!</p>
              <button
                onClick={() => {
                  setEditingHabit(undefined)
                  setIsModalOpen(true)
                }}
                className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 flex items-center space-x-2 mx-auto transition-colors"
              >
                <PlusIcon className="w-4 h-4" />
                <span>Create Your First Habit</span>
              </button>
            </>
          ) : (
            <>
              <Target className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No {categoryFilter.toLowerCase()} habits</h3>
              <p className="text-gray-600 mb-6">Create a {categoryFilter.toLowerCase()} habit to get started!</p>
              <button
                onClick={() => setCategoryFilter('all')}
                className="text-blue-600 hover:text-blue-800 font-medium"
              >
                Show all habits
              </button>
            </>
          )}
        </div>
      )}

      {/* Habit Ideas for empty state */}
      {habits.length === 0 && !loading && (
        <div className="mt-8">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Popular habit ideas:</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-green-50 border border-green-200 p-4 rounded-lg">
              <div className="flex items-center space-x-2 mb-2">
                <div className="w-6 h-6 bg-green-600 rounded-full flex items-center justify-center text-white text-sm font-bold">P</div>
                <h4 className="font-medium text-green-900">Personal Health</h4>
              </div>
              <p className="text-sm text-green-700">Drink water, exercise, meditate, read</p>
            </div>
            
            <div className="bg-blue-50 border border-blue-200 p-4 rounded-lg">
              <div className="flex items-center space-x-2 mb-2">
                <div className="w-6 h-6 bg-blue-600 rounded-full flex items-center justify-center text-white text-sm font-bold">W</div>
                <h4 className="font-medium text-blue-900">Work Productivity</h4>
              </div>
              <p className="text-sm text-blue-700">Review goals, learn skills, plan tasks</p>
            </div>
            
            <div className="bg-pink-50 border border-pink-200 p-4 rounded-lg">
              <div className="flex items-center space-x-2 mb-2">
                <div className="w-6 h-6 bg-pink-600 rounded-full flex items-center justify-center text-white text-sm font-bold">L</div>
                <h4 className="font-medium text-pink-900">Relationships</h4>
              </div>
              <p className="text-sm text-pink-700">Call family, date nights, gratitude</p>
            </div>
          </div>
        </div>
      )}

      {/* Habit Modal */}
      <HabitModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false)
          setEditingHabit(undefined)
          setActiveDropdown(null)
        }}
        onSave={editingHabit ? handleUpdateHabit : handleCreateHabit}
        habit={editingHabit}
        title={editingHabit ? 'Edit Habit' : 'Create New Habit'}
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