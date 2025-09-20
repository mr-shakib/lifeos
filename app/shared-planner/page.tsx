'use client'

import { useSession } from 'next-auth/react'
import { useState, useEffect } from 'react'
import { 
  PlusIcon, 
  Heart, 
  Calendar, 
  MapPin,
  DollarSign,
  MoreHorizontalIcon,
  EditIcon,
  TrashIcon,
  FilterIcon,
  Flag,
  User,
  CheckCircleIcon,
  ClockIcon,
  XCircleIcon,
  PlayCircleIcon
} from 'lucide-react'
import PlanModal from '@/components/PlanModal'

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

export default function SharedPlannerPage() {
  const { data: session, status } = useSession()
  const [plans, setPlans] = useState<SharedPlan[]>([])
  const [loading, setLoading] = useState(true)
  const [typeFilter, setTypeFilter] = useState<'all' | 'date' | 'trip' | 'goal'>('all')
  const [statusFilter, setStatusFilter] = useState<'all' | 'planned' | 'in-progress' | 'completed'>('all')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingPlan, setEditingPlan] = useState<SharedPlan | undefined>()
  const [deletingPlanId, setDeletingPlanId] = useState<string | null>(null)
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null)

  // Fetch plans from API
  const fetchPlans = async () => {
    try {
      const response = await fetch('/api/shared-plans')
      if (response.ok) {
        const data = await response.json()
        setPlans(data)
      } else {
        console.error('Failed to fetch plans')
      }
    } catch (error) {
      console.error('Error fetching plans:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (session) {
      fetchPlans()
    }
  }, [session])

  // Create new plan
  const handleCreatePlan = async (planData: Omit<SharedPlan, '_id' | 'createdAt' | 'updatedAt'>) => {
    try {
      const response = await fetch('/api/shared-plans', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(planData),
      })

      if (response.ok) {
        await fetchPlans() // Refresh plans list
        setIsModalOpen(false)
      } else {
        throw new Error('Failed to create plan')
      }
    } catch (error) {
      console.error('Error creating plan:', error)
      throw error
    }
  }

  // Update plan
  const handleUpdatePlan = async (planData: Omit<SharedPlan, '_id' | 'createdAt' | 'updatedAt'>) => {
    if (!editingPlan) return

    try {
      const response = await fetch(`/api/shared-plans/${editingPlan._id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(planData),
      })

      if (response.ok) {
        await fetchPlans() // Refresh plans list
        setEditingPlan(undefined)
        setIsModalOpen(false)
      } else {
        throw new Error('Failed to update plan')
      }
    } catch (error) {
      console.error('Error updating plan:', error)
      throw error
    }
  }

  // Delete plan
  const handleDeletePlan = async (planId: string) => {
    setDeletingPlanId(planId)
    try {
      const response = await fetch(`/api/shared-plans/${planId}`, {
        method: 'DELETE',
      })

      if (response.ok) {
        await fetchPlans() // Refresh plans list
      } else {
        throw new Error('Failed to delete plan')
      }
    } catch (error) {
      console.error('Error deleting plan:', error)
    } finally {
      setDeletingPlanId(null)
    }
  }

  // Filter plans
  const filteredPlans = plans.filter(plan => {
    const typeMatch = typeFilter === 'all' || plan.type === typeFilter
    const statusMatch = statusFilter === 'all' || plan.status === statusFilter
    return typeMatch && statusMatch
  })

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'date':
        return '💕'
      case 'trip':
        return '✈️'
      case 'goal':
        return '🎯'
      default:
        return '📋'
    }
  }

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'date':
        return 'bg-pink-100 text-pink-800 border-pink-200'
      case 'trip':
        return 'bg-blue-100 text-blue-800 border-blue-200'
      case 'goal':
        return 'bg-purple-100 text-purple-800 border-purple-200'
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200'
    }
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high':
        return 'bg-red-100 text-red-800 border-red-200'
      case 'medium':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200'
      case 'low':
        return 'bg-green-100 text-green-800 border-green-200'
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200'
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'planned':
        return <ClockIcon className="w-4 h-4 text-blue-600" />
      case 'in-progress':
        return <PlayCircleIcon className="w-4 h-4 text-orange-600" />
      case 'completed':
        return <CheckCircleIcon className="w-4 h-4 text-green-600" />
      case 'cancelled':
        return <XCircleIcon className="w-4 h-4 text-red-600" />
      default:
        return <ClockIcon className="w-4 h-4 text-gray-600" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'planned':
        return 'bg-blue-100 text-blue-800 border-blue-200'
      case 'in-progress':
        return 'bg-orange-100 text-orange-800 border-orange-200'
      case 'completed':
        return 'bg-green-100 text-green-800 border-green-200'
      case 'cancelled':
        return 'bg-red-100 text-red-800 border-red-200'
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200'
    }
  }

  const formatCurrency = (amount: number | null) => {
    if (!amount) return null
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount)
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    const today = new Date()
    const timeDiff = date.getTime() - today.getTime()
    const daysDiff = Math.ceil(timeDiff / (1000 * 3600 * 24))
    
    if (daysDiff === 0) {
      return 'Today'
    } else if (daysDiff === 1) {
      return 'Tomorrow'
    } else if (daysDiff === -1) {
      return 'Yesterday'
    } else if (daysDiff > 0) {
      return `In ${daysDiff} days`
    } else {
      return `${Math.abs(daysDiff)} days ago`
    }
  }

  const getDateString = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    })
  }

  if (status === 'loading' || loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-pink-50 to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <div className="relative">
            <div className="w-16 h-16 border-4 border-pink-200 border-t-pink-600 rounded-full animate-spin mx-auto"></div>
            <Heart className="w-6 h-6 text-pink-600 absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2" />
          </div>
          <p className="mt-4 text-gray-600 font-medium">Loading your shared plans...</p>
        </div>
      </div>
    )
  }

  if (!session) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-pink-50 to-purple-50 flex items-center justify-center p-4">
        <div className="text-center">
          <Heart className="w-16 h-16 text-pink-300 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Sign in to plan together</h2>
          <p className="text-gray-600">Please sign in to create and manage your shared plans.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-pink-50 to-purple-50">
      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center space-x-3 mb-2">
                <div className="w-12 h-12 bg-gradient-to-r from-pink-500 to-purple-500 rounded-2xl flex items-center justify-center">
                  <Heart className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h1 className="text-2xl font-bold text-gray-900">Shared Planner</h1>
                  <p className="text-gray-600">Plan dates, trips, and goals together</p>
                </div>
              </div>
            </div>
            <button 
              onClick={() => {
                setEditingPlan(undefined)
                setIsModalOpen(true)
              }}
              className="mt-4 sm:mt-0 bg-gradient-to-r from-pink-600 to-purple-600 text-white px-6 py-3 rounded-xl hover:from-pink-700 hover:to-purple-700 flex items-center space-x-2 transition-all shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
            >
              <PlusIcon className="w-5 h-5" />
              <span>Create Plan</span>
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-6">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            {/* Type Filter */}
            <div className="flex items-center space-x-4">
              <FilterIcon className="w-5 h-5 text-gray-500" />
              <span className="text-sm font-medium text-gray-700">Type:</span>
              <div className="flex space-x-2">
                {(['all', 'date', 'trip', 'goal'] as const).map((type) => (
                  <button
                    key={type}
                    onClick={() => setTypeFilter(type)}
                    className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                      typeFilter === type
                        ? 'bg-pink-600 text-white shadow-lg'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {type === 'all' ? 'All' : `${getTypeIcon(type)} ${type.charAt(0).toUpperCase() + type.slice(1)}`}
                  </button>
                ))}
              </div>
            </div>

            {/* Status Filter */}
            <div className="flex items-center space-x-4">
              <span className="text-sm font-medium text-gray-700">Status:</span>
              <div className="flex space-x-2">
                {(['all', 'planned', 'in-progress', 'completed'] as const).map((status) => (
                  <button
                    key={status}
                    onClick={() => setStatusFilter(status)}
                    className={`px-4 py-2 rounded-xl text-sm font-medium transition-all capitalize ${
                      statusFilter === status
                        ? 'bg-purple-600 text-white shadow-lg'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {status === 'all' ? 'All' : status.replace('-', ' ')}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Plans Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPlans.length > 0 ? (
            filteredPlans.map((plan) => {
              const isDeleting = deletingPlanId === plan._id
              
              return (
                <div
                  key={plan._id}
                  className="bg-white rounded-2xl shadow-sm border border-gray-100 hover:shadow-lg transition-all duration-200 overflow-hidden group"
                >
                  {/* Plan Header */}
                  <div className="p-6 pb-4">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center space-x-3">
                        <div className="text-3xl">{getTypeIcon(plan.type)}</div>
                        <div className="flex-1">
                          <h3 className="font-semibold text-gray-900 text-lg line-clamp-1">
                            {plan.title}
                          </h3>
                          <div className="flex items-center space-x-2 mt-1">
                            <span className={`inline-flex items-center px-2 py-1 rounded-lg text-xs font-medium border ${getTypeColor(plan.type)}`}>
                              {plan.type.charAt(0).toUpperCase() + plan.type.slice(1)}
                            </span>
                            <span className={`inline-flex items-center px-2 py-1 rounded-lg text-xs font-medium border ${getPriorityColor(plan.priority)}`}>
                              {plan.priority.charAt(0).toUpperCase() + plan.priority.slice(1)}
                            </span>
                          </div>
                        </div>
                      </div>
                      
                      <div className="relative">
                        <button
                          onClick={() => setActiveDropdown(activeDropdown === plan._id ? null : plan._id)}
                          className="p-2 hover:bg-gray-100 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                          disabled={isDeleting}
                        >
                          <MoreHorizontalIcon className="w-5 h-5 text-gray-500" />
                        </button>

                        {activeDropdown === plan._id && (
                          <div className="absolute right-0 top-10 bg-white border border-gray-200 rounded-xl shadow-lg z-10 min-w-[140px] py-1">
                            <button
                              onClick={() => {
                                setEditingPlan(plan)
                                setIsModalOpen(true)
                                setActiveDropdown(null)
                              }}
                              className="flex items-center space-x-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 w-full text-left"
                            >
                              <EditIcon className="w-4 h-4" />
                              <span>Edit Plan</span>
                            </button>
                            
                            <div className="border-t border-gray-100 my-1">
                              <button
                                onClick={() => {
                                  handleDeletePlan(plan._id)
                                  setActiveDropdown(null)
                                }}
                                className="flex items-center space-x-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50 w-full text-left"
                                disabled={isDeleting}
                              >
                                <TrashIcon className="w-4 h-4" />
                                <span>{isDeleting ? 'Deleting...' : 'Delete'}</span>
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Plan Details */}
                    <div className="space-y-3">
                      <div className="flex items-center space-x-2 text-gray-600">
                        <Calendar className="w-4 h-4" />
                        <span className="text-sm">{getDateString(plan.date)}</span>
                        <span className="text-xs px-2 py-1 bg-gray-100 rounded-full">
                          {formatDate(plan.date)}
                        </span>
                      </div>

                      {plan.location && (
                        <div className="flex items-center space-x-2 text-gray-600">
                          <MapPin className="w-4 h-4" />
                          <span className="text-sm">{plan.location}</span>
                        </div>
                      )}

                      {plan.budget && (
                        <div className="flex items-center space-x-2 text-gray-600">
                          <DollarSign className="w-4 h-4" />
                          <span className="text-sm">{formatCurrency(plan.budget)}</span>
                        </div>
                      )}

                      {plan.partnerName && (
                        <div className="flex items-center space-x-2 text-gray-600">
                          <User className="w-4 h-4" />
                          <span className="text-sm">With {plan.partnerName}</span>
                        </div>
                      )}

                      {plan.description && (
                        <p className="text-sm text-gray-600 line-clamp-2 bg-gray-50 p-3 rounded-lg">
                          {plan.description}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Plan Footer */}
                  <div className="px-6 py-4 bg-gray-50 border-t border-gray-100">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        {getStatusIcon(plan.status)}
                        <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(plan.status)}`}>
                          {plan.status.charAt(0).toUpperCase() + plan.status.slice(1).replace('-', ' ')}
                        </span>
                      </div>
                      <div className="text-xs text-gray-500">
                        Created {new Date(plan.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                </div>
              )
            })
          ) : (
            <div className="col-span-full">
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-12 text-center">
                <Heart className="w-16 h-16 text-pink-300 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  {typeFilter === 'all' && statusFilter === 'all' 
                    ? "No shared plans yet"
                    : "No plans match your filters"
                  }
                </h3>
                <p className="text-gray-600 mb-6">
                  {typeFilter === 'all' && statusFilter === 'all'
                    ? "Start planning beautiful moments together with your first shared plan."
                    : "Try adjusting your filters to see more plans."
                  }
                </p>
                <button
                  onClick={() => {
                    setEditingPlan(undefined)
                    setIsModalOpen(true)
                  }}
                  className="bg-gradient-to-r from-pink-600 to-purple-600 text-white px-6 py-3 rounded-xl hover:from-pink-700 hover:to-purple-700 flex items-center space-x-2 mx-auto transition-all shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
                >
                  <PlusIcon className="w-5 h-5" />
                  <span>Create Your First Plan</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Plan Modal */}
        <PlanModal
          isOpen={isModalOpen}
          onClose={() => {
            setIsModalOpen(false)
            setEditingPlan(undefined)
            setActiveDropdown(null)
          }}
          onSave={editingPlan ? handleUpdatePlan : handleCreatePlan}
          plan={editingPlan}
          title={editingPlan ? 'Edit Shared Plan' : 'Create New Plan'}
        />

        {/* Click outside to close dropdown */}
        {activeDropdown && (
          <div 
            className="fixed inset-0 z-10"
            onClick={() => setActiveDropdown(null)}
          />
        )}
      </div>
    </div>
  )
}