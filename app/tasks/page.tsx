'use client'

import { useSession } from 'next-auth/react'
import { useState, useEffect } from 'react'
import { 
  PlusIcon, 
  CheckCircleIcon, 
  ClockIcon, 
  AlertTriangleIcon,
  MoreHorizontalIcon,
  EditIcon,
  TrashIcon,
  CheckIcon,
  PlayIcon,
  PauseIcon,
  CalendarIcon,
  FilterIcon
} from 'lucide-react'
import TaskModal from '@/components/TaskModal'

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

export default function TasksPage() {
  const { data: session, status } = useSession()
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<'all' | 'todo' | 'in-progress' | 'completed'>('all')
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'Personal' | 'Professional' | 'Love'>('all')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingTask, setEditingTask] = useState<Task | undefined>()
  const [deletingTaskId, setDeletingTaskId] = useState<string | null>(null)
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null)

  // Fetch tasks from API
  const fetchTasks = async () => {
    try {
      const response = await fetch('/api/tasks')
      if (response.ok) {
        const data = await response.json()
        setTasks(data)
      } else {
        console.error('Failed to fetch tasks')
      }
    } catch (error) {
      console.error('Error fetching tasks:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (session) {
      fetchTasks()
    }
  }, [session])

  // Create new task
  const handleCreateTask = async (taskData: Omit<Task, '_id' | 'createdAt' | 'updatedAt'>) => {
    try {
      const response = await fetch('/api/tasks', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(taskData),
      })

      if (response.ok) {
        await fetchTasks() // Refresh tasks list
        setIsModalOpen(false)
      } else {
        throw new Error('Failed to create task')
      }
    } catch (error) {
      console.error('Error creating task:', error)
      throw error
    }
  }

  // Update task
  const handleUpdateTask = async (taskData: Omit<Task, '_id' | 'createdAt' | 'updatedAt'>) => {
    if (!editingTask) return

    try {
      const response = await fetch(`/api/tasks/${editingTask._id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(taskData),
      })

      if (response.ok) {
        await fetchTasks() // Refresh tasks list
        setEditingTask(undefined)
        setIsModalOpen(false)
      } else {
        throw new Error('Failed to update task')
      }
    } catch (error) {
      console.error('Error updating task:', error)
      throw error
    }
  }

  // Delete task
  const handleDeleteTask = async (taskId: string) => {
    setDeletingTaskId(taskId)
    try {
      const response = await fetch(`/api/tasks/${taskId}`, {
        method: 'DELETE',
      })

      if (response.ok) {
        await fetchTasks() // Refresh tasks list
      } else {
        throw new Error('Failed to delete task')
      }
    } catch (error) {
      console.error('Error deleting task:', error)
    } finally {
      setDeletingTaskId(null)
    }
  }

  // Toggle task status
  const handleToggleStatus = async (task: Task) => {
    const newStatus = task.status === 'completed' ? 'todo' : 'completed'
    
    try {
      const response = await fetch(`/api/tasks/${task._id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: newStatus }),
      })

      if (response.ok) {
        await fetchTasks() // Refresh tasks list
      }
    } catch (error) {
      console.error('Error updating task status:', error)
    }
  }

  // Update task status to in-progress
  const handleStartTask = async (task: Task) => {
    try {
      const response = await fetch(`/api/tasks/${task._id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: 'in-progress' }),
      })

      if (response.ok) {
        await fetchTasks()
      }
    } catch (error) {
      console.error('Error updating task status:', error)
    }
  }

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'Personal':
        return {
          bg: 'bg-green-50',
          border: 'border-green-200',
          text: 'text-green-800',
          icon: 'text-green-600',
          accent: 'border-l-green-500'
        }
      case 'Professional':
        return {
          bg: 'bg-blue-50',
          border: 'border-blue-200',
          text: 'text-blue-800',
          icon: 'text-blue-600',
          accent: 'border-l-blue-500'
        }
      case 'Love':
        return {
          bg: 'bg-pink-50',
          border: 'border-pink-200',
          text: 'text-pink-800',
          icon: 'text-pink-600',
          accent: 'border-l-pink-500'
        }
      default:
        return {
          bg: 'bg-gray-50',
          border: 'border-gray-200',
          text: 'text-gray-800',
          icon: 'text-gray-600',
          accent: 'border-l-gray-500'
        }
    }
  }

  const getPriorityIcon = (priority: string) => {
    switch (priority) {
      case 'high':
        return <AlertTriangleIcon className="w-4 h-4 text-red-500" />
      case 'medium':
        return <ClockIcon className="w-4 h-4 text-yellow-500" />
      case 'low':
        return <CheckCircleIcon className="w-4 h-4 text-green-500" />
      default:
        return <ClockIcon className="w-4 h-4 text-gray-500" />
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckIcon className="w-4 h-4 text-green-600" />
      case 'in-progress':
        return <PlayIcon className="w-4 h-4 text-blue-600" />
      default:
        return <PauseIcon className="w-4 h-4 text-gray-600" />
    }
  }

  const filteredTasks = tasks.filter(task => {
    const statusMatch = filter === 'all' || task.status === filter
    const categoryMatch = categoryFilter === 'all' || task.category === categoryFilter
    return statusMatch && categoryMatch
  })

  const taskStats = {
    total: tasks.length,
    completed: tasks.filter(t => t.status === 'completed').length,
    inProgress: tasks.filter(t => t.status === 'in-progress').length,
    todo: tasks.filter(t => t.status === 'todo').length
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
        <CheckCircleIcon className="w-16 h-16 text-gray-300 mx-auto mb-4" />
        <h2 className="text-xl font-semibold text-gray-900 mb-2">Sign in to access your tasks</h2>
        <p className="text-gray-600">Please sign in to view and manage your tasks.</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Tasks</h1>
          <p className="text-gray-600 mt-1">Manage your tasks and stay organized</p>
        </div>
        <button 
          onClick={() => {
            setEditingTask(undefined)
            setIsModalOpen(true)
          }}
          className="mt-4 sm:mt-0 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 flex items-center space-x-2 transition-colors"
        >
          <PlusIcon className="w-4 h-4" />
          <span>Add Task</span>
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-lg shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Tasks</p>
              <p className="text-2xl font-bold text-gray-900">{taskStats.total}</p>
            </div>
            <CheckCircleIcon className="w-8 h-8 text-gray-600" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-lg shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">To Do</p>
              <p className="text-2xl font-bold text-gray-600">{taskStats.todo}</p>
            </div>
            <PauseIcon className="w-8 h-8 text-gray-600" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-lg shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">In Progress</p>
              <p className="text-2xl font-bold text-blue-600">{taskStats.inProgress}</p>
            </div>
            <PlayIcon className="w-8 h-8 text-blue-600" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-lg shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Completed</p>
              <p className="text-2xl font-bold text-green-600">{taskStats.completed}</p>
            </div>
            <CheckIcon className="w-8 h-8 text-green-600" />
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex items-center space-x-2">
          <FilterIcon className="w-4 h-4 text-gray-500" />
          <span className="text-sm font-medium text-gray-700">Status:</span>
          <div className="flex space-x-1">
            {['all', 'todo', 'in-progress', 'completed'].map((filterOption) => (
              <button
                key={filterOption}
                onClick={() => setFilter(filterOption as any)}
                className={`px-3 py-1 rounded-lg text-sm font-medium capitalize transition-colors ${
                  filter === filterOption
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {filterOption.replace('-', ' ')}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <span className="text-sm font-medium text-gray-700">Category:</span>
          <div className="flex space-x-1">
            {['all', 'Personal', 'Professional', 'Love'].map((categoryOption) => (
              <button
                key={categoryOption}
                onClick={() => setCategoryFilter(categoryOption as any)}
                className={`px-3 py-1 rounded-lg text-sm font-medium transition-colors ${
                  categoryFilter === categoryOption
                    ? 'bg-purple-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {categoryOption}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Tasks Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
        {filteredTasks.map((task) => {
          const colors = getCategoryColor(task.category)
          const isDeleting = deletingTaskId === task._id
          
          return (
            <div key={task._id} className={`bg-white rounded-lg shadow-sm border-l-4 ${colors.accent} ${colors.border} hover:shadow-md transition-all duration-200 group relative`}>
              <div className="p-4">
                {/* Task Header */}
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center space-x-2 flex-1">
                    <div className="flex items-center space-x-1">
                      {getPriorityIcon(task.priority)}
                      <span className={`text-xs px-2 py-1 rounded-full font-medium ${colors.text} ${colors.bg}`}>
                        {task.category}
                      </span>
                    </div>
                  </div>
                  
                  {/* Actions Dropdown */}
                  <div className="relative">
                    <button
                      onClick={() => setActiveDropdown(activeDropdown === task._id ? null : task._id)}
                      className="p-1 hover:bg-gray-100 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                      disabled={isDeleting}
                    >
                      <MoreHorizontalIcon className="w-4 h-4 text-gray-500" />
                    </button>

                    {activeDropdown === task._id && (
                      <div className="absolute right-0 top-8 bg-white border border-gray-200 rounded-lg shadow-lg z-10 min-w-[120px]">
                        <button
                          onClick={() => {
                            setEditingTask(task)
                            setIsModalOpen(true)
                            setActiveDropdown(null)
                          }}
                          className="flex items-center space-x-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 w-full text-left"
                        >
                          <EditIcon className="w-3 h-3" />
                          <span>Edit</span>
                        </button>
                        
                        {task.status !== 'in-progress' && task.status !== 'completed' && (
                          <button
                            onClick={() => {
                              handleStartTask(task)
                              setActiveDropdown(null)
                            }}
                            className="flex items-center space-x-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 w-full text-left"
                          >
                            <PlayIcon className="w-3 h-3" />
                            <span>Start</span>
                          </button>
                        )}
                        
                        <button
                          onClick={() => {
                            handleToggleStatus(task)
                            setActiveDropdown(null)
                          }}
                          className="flex items-center space-x-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 w-full text-left"
                        >
                          <CheckIcon className="w-3 h-3" />
                          <span>{task.status === 'completed' ? 'Mark Todo' : 'Mark Done'}</span>
                        </button>
                        
                        <div className="border-t border-gray-100">
                          <button
                            onClick={() => {
                              handleDeleteTask(task._id)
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

                {/* Task Title and Status */}
                <div className="flex items-center justify-between mb-2">
                  <h3 className={`font-semibold ${task.status === 'completed' ? 'line-through text-gray-500' : 'text-gray-900'}`}>
                    {task.title}
                  </h3>
                  <div className="flex items-center space-x-1">
                    {getStatusIcon(task.status)}
                    <span className={`text-xs font-medium capitalize ${
                      task.status === 'completed' ? 'text-green-600' : 
                      task.status === 'in-progress' ? 'text-blue-600' : 
                      'text-gray-600'
                    }`}>
                      {task.status.replace('-', ' ')}
                    </span>
                  </div>
                </div>

                {/* Description */}
                {task.description && (
                  <p className="text-sm text-gray-600 mb-3 line-clamp-2">
                    {task.description}
                  </p>
                )}

                {/* Footer */}
                <div className="flex items-center justify-between text-xs text-gray-500">
                  <span className="capitalize">
                    Priority: {task.priority}
                  </span>
                  
                  {task.dueDate && (
                    <div className="flex items-center space-x-1">
                      <CalendarIcon className="w-3 h-3" />
                      <span>
                        {new Date(task.dueDate).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric'
                        })}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Quick Complete Button */}
              {task.status !== 'completed' && (
                <div className="absolute -right-2 -top-2">
                  <button
                    onClick={() => handleToggleStatus(task)}
                    className="w-6 h-6 bg-green-600 text-white rounded-full flex items-center justify-center hover:bg-green-700 transition-colors opacity-0 group-hover:opacity-100 shadow-sm"
                    title="Mark as complete"
                  >
                    <CheckIcon className="w-3 h-3" />
                  </button>
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Empty State */}
      {filteredTasks.length === 0 && !loading && (
        <div className="text-center py-12">
          <CheckCircleIcon className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No tasks found</h3>
          <p className="text-gray-600 mb-6">
            {filter === 'all' && categoryFilter === 'all' 
              ? "You haven't created any tasks yet."
              : "No tasks match your current filters."
            }
          </p>
          <button
            onClick={() => {
              setEditingTask(undefined)
              setIsModalOpen(true)
            }}
            className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 flex items-center space-x-2 mx-auto transition-colors"
          >
            <PlusIcon className="w-4 h-4" />
            <span>Create Your First Task</span>
          </button>
        </div>
      )}

      {/* Task Modal */}
      <TaskModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false)
          setEditingTask(undefined)
          setActiveDropdown(null)
        }}
        onSave={editingTask ? handleUpdateTask : handleCreateTask}
        task={editingTask}
        title={editingTask ? 'Edit Task' : 'Create New Task'}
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