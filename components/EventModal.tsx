'use client'

import { useState, useEffect } from 'react'
import { X, Calendar, Clock, MapPin, FileText, Tag, CheckIcon } from 'lucide-react'

interface Event {
  _id?: string
  title: string
  description: string
  category: 'Personal' | 'Professional' | 'Love'
  date: string
  time: string
  location: string
  allDay: boolean
}

interface EventModalProps {
  isOpen: boolean
  onClose: () => void
  onSave: (event: Omit<Event, '_id'>) => Promise<void>
  event?: Event
  title: string
  selectedDate?: string
}

export default function EventModal({ isOpen, onClose, onSave, event, title, selectedDate }: EventModalProps) {
  const [formData, setFormData] = useState<Omit<Event, '_id'>>({
    title: '',
    description: '',
    category: 'Personal',
    date: selectedDate || new Date().toISOString().split('T')[0],
    time: '12:00',
    location: '',
    allDay: false
  })
  const [isLoading, setIsLoading] = useState(false)
  const [errors, setErrors] = useState<{ [key: string]: string }>({})

  // Initialize form with event data when editing
  useEffect(() => {
    if (event) {
      setFormData({
        title: event.title || '',
        description: event.description || '',
        category: event.category || 'Personal',
        date: event.date || new Date().toISOString().split('T')[0],
        time: event.time || '12:00',
        location: event.location || '',
        allDay: event.allDay || false
      })
    } else {
      // Reset form for new event
      setFormData({
        title: '',
        description: '',
        category: 'Personal',
        date: selectedDate || new Date().toISOString().split('T')[0],
        time: '12:00',
        location: '',
        allDay: false
      })
    }
    setErrors({})
  }, [event, isOpen, selectedDate])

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

    if (!formData.allDay && !formData.time) {
      newErrors.time = 'Time is required for timed events'
    }

    if (formData.location && formData.location.length > 200) {
      newErrors.location = 'Location must be less than 200 characters'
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
      console.error('Failed to save event:', error)
      setErrors({ submit: 'Failed to save event. Please try again.' })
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

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'Personal':
        return 'bg-green-50 border-green-200 text-green-800'
      case 'Professional':
        return 'bg-blue-50 border-blue-200 text-blue-800'
      case 'Love':
        return 'bg-pink-50 border-pink-200 text-pink-800'
      default:
        return 'bg-gray-50 border-gray-200 text-gray-800'
    }
  }

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'Personal':
        return '🏠'
      case 'Professional':
        return '💼'
      case 'Love':
        return '💕'
      default:
        return '📅'
    }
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

  const formatTime = (timeString: string) => {
    if (!timeString) return ''
    const [hours, minutes] = timeString.split(':')
    const hour = parseInt(hours, 10)
    const ampm = hour >= 12 ? 'PM' : 'AM'
    const displayHour = hour % 12 || 12
    return `${displayHour}:${minutes} ${ampm}`
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center space-x-3">
            <Calendar className="w-6 h-6 text-blue-600" />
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

          {/* Event Title */}
          <div>
            <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-2">
              <div className="flex items-center space-x-2">
                <Tag className="w-4 h-4" />
                <span>Event Title *</span>
              </div>
            </label>
            <input
              type="text"
              id="title"
              value={formData.title}
              onChange={(e) => handleChange('title', e.target.value)}
              placeholder="e.g., Team Meeting, Date Night, Workout"
              maxLength={100}
              className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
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

          {/* Category Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">
              Category
            </label>
            <div className="grid grid-cols-3 gap-3">
              {(['Personal', 'Professional', 'Love'] as const).map((categoryOption) => (
                <button
                  key={categoryOption}
                  type="button"
                  onClick={() => handleChange('category', categoryOption)}
                  className={`p-4 rounded-lg border-2 transition-all ${
                    formData.category === categoryOption
                      ? getCategoryColor(categoryOption)
                      : 'bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100'
                  }`}
                  disabled={isLoading}
                >
                  <div className="text-center">
                    <div className="text-2xl mb-2">{getCategoryIcon(categoryOption)}</div>
                    <span className="text-sm font-medium">{categoryOption}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Date and Time */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Date */}
            <div>
              <label htmlFor="date" className="block text-sm font-medium text-gray-700 mb-2">
                <div className="flex items-center space-x-2">
                  <Calendar className="w-4 h-4" />
                  <span>Date *</span>
                </div>
              </label>
              <input
                type="date"
                id="date"
                value={formData.date}
                onChange={(e) => handleChange('date', e.target.value)}
                className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  errors.date ? 'border-red-300' : 'border-gray-300'
                }`}
                disabled={isLoading}
              />
              {errors.date && (
                <p className="mt-1 text-sm text-red-600">{errors.date}</p>
              )}
            </div>

            {/* Time */}
            <div>
              <label htmlFor="time" className="block text-sm font-medium text-gray-700 mb-2">
                <div className="flex items-center space-x-2">
                  <Clock className="w-4 h-4" />
                  <span>Time</span>
                </div>
              </label>
              <div className="space-y-2">
                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={() => handleChange('allDay', !formData.allDay)}
                    className={`flex items-center space-x-2 px-3 py-2 rounded-lg border transition-colors ${
                      formData.allDay 
                        ? 'bg-blue-50 border-blue-200 text-blue-800' 
                        : 'bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100'
                    }`}
                    disabled={isLoading}
                  >
                    <div className={`w-4 h-4 border rounded flex items-center justify-center ${
                      formData.allDay ? 'bg-blue-600 border-blue-600' : 'border-gray-300'
                    }`}>
                      {formData.allDay && <CheckIcon className="w-3 h-3 text-white" />}
                    </div>
                    <span className="text-sm font-medium">All Day</span>
                  </button>
                </div>
                
                {!formData.allDay && (
                  <input
                    type="time"
                    id="time"
                    value={formData.time}
                    onChange={(e) => handleChange('time', e.target.value)}
                    className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                      errors.time ? 'border-red-300' : 'border-gray-300'
                    }`}
                    disabled={isLoading}
                  />
                )}
              </div>
              {errors.time && (
                <p className="mt-1 text-sm text-red-600">{errors.time}</p>
              )}
            </div>
          </div>

          {/* Location */}
          <div>
            <label htmlFor="location" className="block text-sm font-medium text-gray-700 mb-2">
              <div className="flex items-center space-x-2">
                <MapPin className="w-4 h-4" />
                <span>Location (optional)</span>
              </div>
            </label>
            <input
              type="text"
              id="location"
              value={formData.location}
              onChange={(e) => handleChange('location', e.target.value)}
              placeholder="e.g., Conference Room A, Central Park, Home"
              maxLength={200}
              className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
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
              placeholder="Add details about this event..."
              rows={3}
              maxLength={500}
              className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none ${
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
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
            <h4 className="text-sm font-medium text-gray-700 mb-3 flex items-center space-x-2">
              <Calendar className="w-4 h-4" />
              <span>Preview</span>
            </h4>
            <div className="bg-white rounded-lg p-4 border-l-4 border-blue-500">
              <div className="flex items-start justify-between mb-2">
                <div className="flex-1">
                  <h5 className="font-semibold text-gray-900 text-lg">
                    {formData.title || 'Your Event Title'}
                  </h5>
                  <div className="flex items-center space-x-2 mt-1">
                    <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getCategoryColor(formData.category)}`}>
                      {getCategoryIcon(formData.category)} {formData.category}
                    </span>
                  </div>
                </div>
              </div>
              
              <div className="space-y-2 text-sm text-gray-600">
                <div className="flex items-center space-x-2">
                  <Calendar className="w-4 h-4 text-gray-400" />
                  <span>{formatDate(formData.date)}</span>
                </div>
                
                {!formData.allDay && formData.time && (
                  <div className="flex items-center space-x-2">
                    <Clock className="w-4 h-4 text-gray-400" />
                    <span>{formatTime(formData.time)}</span>
                  </div>
                )}
                
                {formData.allDay && (
                  <div className="flex items-center space-x-2">
                    <Clock className="w-4 h-4 text-gray-400" />
                    <span>All Day</span>
                  </div>
                )}
                
                {formData.location && (
                  <div className="flex items-center space-x-2">
                    <MapPin className="w-4 h-4 text-gray-400" />
                    <span>{formData.location}</span>
                  </div>
                )}
              </div>

              {formData.description && (
                <p className="text-sm text-gray-600 mt-3 p-2 bg-gray-50 rounded">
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
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
              disabled={isLoading}
            >
              {isLoading ? 'Saving...' : event ? 'Update Event' : 'Create Event'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}