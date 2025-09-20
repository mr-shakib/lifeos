'use client'

import { useState, useEffect } from 'react'
import { X, Heart, Calendar, MapPin, DollarSign, FileText, Flag, User, CheckIcon } from 'lucide-react'

interface SharedPlan {
  _id?: string
  title: string
  description: string
  type: 'date' | 'trip' | 'goal'
  date: string
  location: string
  budget: number | null
  priority: 'low' | 'medium' | 'high'
  partnerName: string
  status: 'planned' | 'in-progress' | 'completed' | 'cancelled'
}

interface PlanModalProps {
  isOpen: boolean
  onClose: () => void
  onSave: (plan: Omit<SharedPlan, '_id'>) => Promise<void>
  plan?: SharedPlan
  title: string
}

export default function PlanModal({ isOpen, onClose, onSave, plan, title }: PlanModalProps) {
  const [formData, setFormData] = useState<Omit<SharedPlan, '_id'>>({
    title: '',
    description: '',
    type: 'date',
    date: new Date().toISOString().split('T')[0],
    location: '',
    budget: null,
    priority: 'medium',
    partnerName: '',
    status: 'planned'
  })
  const [isLoading, setIsLoading] = useState(false)
  const [errors, setErrors] = useState<{ [key: string]: string }>({})

  // Initialize form with plan data when editing
  useEffect(() => {
    if (plan) {
      setFormData({
        title: plan.title || '',
        description: plan.description || '',
        type: plan.type || 'date',
        date: plan.date || new Date().toISOString().split('T')[0],
        location: plan.location || '',
        budget: plan.budget || null,
        priority: plan.priority || 'medium',
        partnerName: plan.partnerName || '',
        status: plan.status || 'planned'
      })
    } else {
      // Reset form for new plan
      setFormData({
        title: '',
        description: '',
        type: 'date',
        date: new Date().toISOString().split('T')[0],
        location: '',
        budget: null,
        priority: 'medium',
        partnerName: '',
        status: 'planned'
      })
    }
    setErrors({})
  }, [plan, isOpen])

  const validateForm = () => {
    const newErrors: { [key: string]: string } = {}
    
    if (!formData.title.trim()) {
      newErrors.title = 'Title is required'
    } else if (formData.title.length > 100) {
      newErrors.title = 'Title must be less than 100 characters'
    }
    
    if (formData.description && formData.description.length > 500) {
      newErrors.description = 'Description must be less than 500 characters'
    }

    if (!formData.date) {
      newErrors.date = 'Date is required'
    } else {
      // Check if date is not too far in the future (5 years)
      const selectedDate = new Date(formData.date)
      const fiveYearsFromNow = new Date()
      fiveYearsFromNow.setFullYear(fiveYearsFromNow.getFullYear() + 5)
      
      if (selectedDate > fiveYearsFromNow) {
        newErrors.date = 'Date cannot be more than 5 years in the future'
      }
    }

    if (formData.location && formData.location.length > 200) {
      newErrors.location = 'Location must be less than 200 characters'
    }

    if (formData.budget && (formData.budget < 0 || formData.budget > 1000000)) {
      newErrors.budget = 'Budget must be between $0 and $1,000,000'
    }

    if (formData.partnerName && formData.partnerName.length > 50) {
      newErrors.partnerName = 'Partner name must be less than 50 characters'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!validateForm()) {
      return
    }

    setIsLoading(true)
    try {
      await onSave(formData)
      onClose()
    } catch (error) {
      console.error('Failed to save plan:', error)
      setErrors({ submit: 'Failed to save plan. Please try again.' })
    } finally {
      setIsLoading(false)
    }
  }

  const handleChange = (field: keyof typeof formData, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }))
    
    // Clear field error when user starts typing
    if (errors[field]) {
      setErrors(prev => {
        const newErrors = { ...prev }
        delete newErrors[field]
        return newErrors
      })
    }
  }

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
        return 'bg-pink-50 border-pink-200 text-pink-800'
      case 'trip':
        return 'bg-blue-50 border-blue-200 text-blue-800'
      case 'goal':
        return 'bg-purple-50 border-purple-200 text-purple-800'
      default:
        return 'bg-gray-50 border-gray-200 text-gray-800'
    }
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high':
        return 'bg-red-50 border-red-200 text-red-800'
      case 'medium':
        return 'bg-yellow-50 border-yellow-200 text-yellow-800'
      case 'low':
        return 'bg-green-50 border-green-200 text-green-800'
      default:
        return 'bg-gray-50 border-gray-200 text-gray-800'
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'planned':
        return 'bg-blue-50 border-blue-200 text-blue-800'
      case 'in-progress':
        return 'bg-orange-50 border-orange-200 text-orange-800'
      case 'completed':
        return 'bg-green-50 border-green-200 text-green-800'
      case 'cancelled':
        return 'bg-red-50 border-red-200 text-red-800'
      default:
        return 'bg-gray-50 border-gray-200 text-gray-800'
    }
  }

  const formatCurrency = (amount: number | null) => {
    if (!amount) return '$0'
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount)
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('en-US', { 
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 bg-gradient-to-r from-pink-50 to-purple-50">
          <div className="flex items-center space-x-3">
            <Heart className="w-6 h-6 text-pink-600" />
            <h2 className="text-xl font-semibold text-gray-900">{title}</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 hover:bg-gray-100 rounded-lg transition-colors"
            disabled={isLoading}
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {errors.submit && (
            <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-md text-sm">
              {errors.submit}
            </div>
          )}

          {/* Plan Title */}
          <div>
            <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-2">
              Plan Title *
            </label>
            <input
              type="text"
              id="title"
              value={formData.title}
              onChange={(e) => handleChange('title', e.target.value)}
              placeholder="e.g., Romantic Dinner at Villa Roma, Weekend in Paris, Learn Italian Together"
              maxLength={100}
              className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-500 ${
                errors.title ? 'border-red-300' : 'border-gray-300'
              }`}
              disabled={isLoading}
            />
            <div className="flex justify-between mt-1">
              {errors.title && (
                <p className="text-sm text-red-600">{errors.title}</p>
              )}
              <div className="text-xs text-gray-500 ml-auto">
                {formData.title.length}/100
              </div>
            </div>
          </div>

          {/* Plan Type */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">
              Plan Type
            </label>
            <div className="grid grid-cols-3 gap-3">
              {(['date', 'trip', 'goal'] as const).map((typeOption) => (
                <button
                  key={typeOption}
                  type="button"
                  onClick={() => handleChange('type', typeOption)}
                  className={`p-4 rounded-lg border-2 transition-all ${
                    formData.type === typeOption
                      ? getTypeColor(typeOption)
                      : 'bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100'
                  }`}
                  disabled={isLoading}
                >
                  <div className="text-center">
                    <div className="text-2xl mb-2">{getTypeIcon(typeOption)}</div>
                    <span className="text-sm font-medium capitalize">{typeOption}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Date and Location Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Date */}
            <div>
              <label htmlFor="date" className="block text-sm font-medium text-gray-700 mb-2">
                <div className="flex items-center space-x-2">
                  <Calendar className="w-4 h-4" />
                  <span>Target Date *</span>
                </div>
              </label>
              <input
                type="date"
                id="date"
                value={formData.date}
                onChange={(e) => handleChange('date', e.target.value)}
                className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-500 ${
                  errors.date ? 'border-red-300' : 'border-gray-300'
                }`}
                disabled={isLoading}
              />
              {errors.date && (
                <p className="mt-1 text-sm text-red-600">{errors.date}</p>
              )}
            </div>

            {/* Location */}
            <div>
              <label htmlFor="location" className="block text-sm font-medium text-gray-700 mb-2">
                <div className="flex items-center space-x-2">
                  <MapPin className="w-4 h-4" />
                  <span>Location</span>
                </div>
              </label>
              <input
                type="text"
                id="location"
                value={formData.location}
                onChange={(e) => handleChange('location', e.target.value)}
                placeholder="e.g., Paris, Central Park, Home"
                maxLength={200}
                className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-500 ${
                  errors.location ? 'border-red-300' : 'border-gray-300'
                }`}
                disabled={isLoading}
              />
              <div className="flex justify-between mt-1">
                {errors.location && (
                  <p className="text-sm text-red-600">{errors.location}</p>
                )}
                <div className="text-xs text-gray-500 ml-auto">
                  {formData.location.length}/200
                </div>
              </div>
            </div>
          </div>

          {/* Budget and Partner Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Budget */}
            <div>
              <label htmlFor="budget" className="block text-sm font-medium text-gray-700 mb-2">
                <div className="flex items-center space-x-2">
                  <DollarSign className="w-4 h-4" />
                  <span>Budget (optional)</span>
                </div>
              </label>
              <input
                type="number"
                id="budget"
                value={formData.budget || ''}
                onChange={(e) => handleChange('budget', parseFloat(e.target.value) || null)}
                placeholder="0.00"
                step="0.01"
                min="0"
                max="1000000"
                className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-500 ${
                  errors.budget ? 'border-red-300' : 'border-gray-300'
                }`}
                disabled={isLoading}
              />
              {errors.budget && (
                <p className="mt-1 text-sm text-red-600">{errors.budget}</p>
              )}
            </div>

            {/* Partner Name */}
            <div>
              <label htmlFor="partnerName" className="block text-sm font-medium text-gray-700 mb-2">
                <div className="flex items-center space-x-2">
                  <User className="w-4 h-4" />
                  <span>Partner&apos;s Name</span>
                </div>
              </label>
              <input
                type="text"
                id="partnerName"
                value={formData.partnerName}
                onChange={(e) => handleChange('partnerName', e.target.value)}
                placeholder="Your partner's name"
                maxLength={50}
                className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-500 ${
                  errors.partnerName ? 'border-red-300' : 'border-gray-300'
                }`}
                disabled={isLoading}
              />
              <div className="flex justify-between mt-1">
                {errors.partnerName && (
                  <p className="text-sm text-red-600">{errors.partnerName}</p>
                )}
                <div className="text-xs text-gray-500 ml-auto">
                  {formData.partnerName.length}/50
                </div>
              </div>
            </div>
          </div>

          {/* Priority and Status Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Priority */}
            <div>
              <label htmlFor="priority" className="block text-sm font-medium text-gray-700 mb-2">
                <div className="flex items-center space-x-2">
                  <Flag className="w-4 h-4" />
                  <span>Priority</span>
                </div>
              </label>
              <select
                id="priority"
                value={formData.priority}
                onChange={(e) => handleChange('priority', e.target.value)}
                className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-500 ${
                  errors.priority ? 'border-red-300' : 'border-gray-300'
                }`}
                disabled={isLoading}
              >
                <option value="low">Low Priority</option>
                <option value="medium">Medium Priority</option>
                <option value="high">High Priority</option>
              </select>
            </div>

            {/* Status (only show when editing) */}
            {plan && (
              <div>
                <label htmlFor="status" className="block text-sm font-medium text-gray-700 mb-2">
                  Status
                </label>
                <select
                  id="status"
                  value={formData.status}
                  onChange={(e) => handleChange('status', e.target.value as any)}
                  className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-500 ${
                    errors.status ? 'border-red-300' : 'border-gray-300'
                  }`}
                  disabled={isLoading}
                >
                  <option value="planned">Planned</option>
                  <option value="in-progress">In Progress</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
            )}
          </div>

          {/* Description */}
          <div>
            <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-2">
              <div className="flex items-center space-x-2">
                <FileText className="w-4 h-4" />
                <span>Description (optional)</span>
              </div>
            </label>
            <textarea
              id="description"
              value={formData.description}
              onChange={(e) => handleChange('description', e.target.value)}
              placeholder="Add details about your plan, special notes, or what makes this meaningful to you both..."
              rows={3}
              maxLength={500}
              className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-500 resize-none ${
                errors.description ? 'border-red-300' : 'border-gray-300'
              }`}
              disabled={isLoading}
            />
            <div className="flex justify-between mt-1">
              {errors.description && (
                <p className="text-sm text-red-600">{errors.description}</p>
              )}
              <div className="text-xs text-gray-500 ml-auto">
                {formData.description.length}/500
              </div>
            </div>
          </div>

          {/* Preview */}
          <div className="bg-gradient-to-r from-pink-50 to-purple-50 border border-pink-200 rounded-lg p-4">
            <h4 className="text-sm font-medium text-gray-700 mb-3 flex items-center space-x-2">
              <Heart className="w-4 h-4 text-pink-600" />
              <span>Preview</span>
            </h4>
            <div className="bg-white rounded-lg p-4 border border-pink-200">
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1">
                  <div className="flex items-center space-x-2 mb-2">
                    <span className="text-2xl">{getTypeIcon(formData.type)}</span>
                    <h5 className="font-semibold text-gray-900 text-lg">
                      {formData.title || 'Your Plan Title'}
                    </h5>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getTypeColor(formData.type)}`}>
                      {formData.type.charAt(0).toUpperCase() + formData.type.slice(1)}
                    </span>
                    <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getPriorityColor(formData.priority)}`}>
                      {formData.priority.charAt(0).toUpperCase() + formData.priority.slice(1)} Priority
                    </span>
                    {plan && (
                      <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(formData.status)}`}>
                        {formData.status.charAt(0).toUpperCase() + formData.status.slice(1)}
                      </span>
                    )}
                  </div>
                </div>
              </div>
              
              <div className="space-y-2 text-sm text-gray-600">
                <div className="flex items-center space-x-2">
                  <Calendar className="w-4 h-4 text-gray-400" />
                  <span>{formatDate(formData.date)}</span>
                </div>
                
                {formData.location && (
                  <div className="flex items-center space-x-2">
                    <MapPin className="w-4 h-4 text-gray-400" />
                    <span>{formData.location}</span>
                  </div>
                )}
                
                {formData.budget && (
                  <div className="flex items-center space-x-2">
                    <DollarSign className="w-4 h-4 text-gray-400" />
                    <span>{formatCurrency(formData.budget)}</span>
                  </div>
                )}
                
                {formData.partnerName && (
                  <div className="flex items-center space-x-2">
                    <User className="w-4 h-4 text-gray-400" />
                    <span>With {formData.partnerName}</span>
                  </div>
                )}
              </div>

              {formData.description && (
                <p className="text-sm text-gray-600 mt-3 p-3 bg-gray-50 rounded border">
                  {formData.description}
                </p>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="flex space-x-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
              disabled={isLoading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 px-4 py-2 bg-gradient-to-r from-pink-600 to-purple-600 text-white rounded-lg hover:from-pink-700 hover:to-purple-700 transition-colors disabled:opacity-50"
              disabled={isLoading}
            >
              {isLoading ? 'Saving...' : plan ? 'Update Plan' : 'Create Plan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}