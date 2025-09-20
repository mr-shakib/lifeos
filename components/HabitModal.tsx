'use client'

import { useState, useEffect } from 'react'
import { X, Target, Palette, Type, AlignLeft } from 'lucide-react'

interface Habit {
  _id?: string
  name: string
  description: string
  category: 'Personal' | 'Professional' | 'Love'
  color: string
}

interface HabitModalProps {
  isOpen: boolean
  onClose: () => void
  onSave: (habit: Omit<Habit, '_id'>) => Promise<void>
  habit?: Habit
  title: string
}

const PRESET_COLORS = {
  Personal: [
    '#10b981', '#059669', '#047857', // greens
    '#84cc16', '#65a30d', '#4d7c0f', // limes
    '#eab308', '#ca8a04', '#a16207'  // yellows
  ],
  Professional: [
    '#3b82f6', '#2563eb', '#1d4ed8', // blues
    '#6366f1', '#4f46e5', '#4338ca', // indigos
    '#8b5cf6', '#7c3aed', '#6d28d9'  // purples
  ],
  Love: [
    '#ec4899', '#db2777', '#be185d', // pinks
    '#f43f5e', '#e11d48', '#be123c', // roses
    '#f97316', '#ea580c', '#c2410c'  // oranges
  ]
}

export default function HabitModal({ isOpen, onClose, onSave, habit, title }: HabitModalProps) {
  const [formData, setFormData] = useState<Omit<Habit, '_id'>>({
    name: '',
    description: '',
    category: 'Personal',
    color: '#10b981'
  })
  const [isLoading, setIsLoading] = useState(false)
  const [errors, setErrors] = useState<{ [key: string]: string }>({})

  // Initialize form with habit data when editing
  useEffect(() => {
    if (habit) {
      setFormData({
        name: habit.name || '',
        description: habit.description || '',
        category: habit.category || 'Personal',
        color: habit.color || getDefaultColor(habit.category || 'Personal')
      })
    } else {
      // Reset form for new habit
      setFormData({
        name: '',
        description: '',
        category: 'Personal',
        color: '#10b981'
      })
    }
    setErrors({})
  }, [habit, isOpen])

  // Update color when category changes
  useEffect(() => {
    if (!habit) { // Only for new habits
      setFormData(prev => ({
        ...prev,
        color: getDefaultColor(prev.category)
      }))
    }
  }, [formData.category, habit])

  const validateForm = () => {
    const newErrors: { [key: string]: string } = {}
    
    if (!formData.name.trim()) {
      newErrors.name = 'Habit name is required'
    } else if (formData.name.length > 50) {
      newErrors.name = 'Habit name must be less than 50 characters'
    }
    
    if (formData.description && formData.description.length > 200) {
      newErrors.description = 'Description must be less than 200 characters'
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
      console.error('Failed to save habit:', error)
      setErrors({ submit: 'Failed to save habit. Please try again.' })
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
        return '🎯'
    }
  }

  const getDefaultColor = (category: string): string => {
    switch (category) {
      case 'Personal':
        return '#10b981'
      case 'Professional':
        return '#3b82f6'
      case 'Love':
        return '#ec4899'
      default:
        return '#6b7280'
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center space-x-3">
            <Target className="w-6 h-6 text-blue-600" />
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

          {/* Habit Name */}
          <div>
            <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-2">
              <div className="flex items-center space-x-2">
                <Type className="w-4 h-4" />
                <span>Habit Name *</span>
              </div>
            </label>
            <input
              type="text"
              id="name"
              value={formData.name}
              onChange={(e) => handleChange('name', e.target.value)}
              placeholder="e.g., Drink 8 glasses of water"
              maxLength={50}
              className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                errors.name ? 'border-red-300' : 'border-gray-300'
              }`}
              disabled={isLoading}
            />
            <div className="flex justify-between mt-1">
              {errors.name && (
                <p className="text-sm text-red-600">{errors.name}</p>
              )}
              <div className="text-xs text-gray-500 ml-auto">
                {formData.name.length}/50
              </div>
            </div>
          </div>

          {/* Description */}
          <div>
            <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-2">
              <div className="flex items-center space-x-2">
                <AlignLeft className="w-4 h-4" />
                <span>Description (optional)</span>
              </div>
            </label>
            <textarea
              id="description"
              value={formData.description}
              onChange={(e) => handleChange('description', e.target.value)}
              placeholder="Why is this habit important to you?"
              rows={3}
              maxLength={200}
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
                {formData.description.length}/200
              </div>
            </div>
          </div>

          {/* Color Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">
              <div className="flex items-center space-x-2">
                <Palette className="w-4 h-4" />
                <span>Color Theme</span>
              </div>
            </label>
            <div className="grid grid-cols-9 gap-2">
              {PRESET_COLORS[formData.category].map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => handleChange('color', color)}
                  className={`w-8 h-8 rounded-lg border-2 transition-all ${
                    formData.color === color
                      ? 'border-gray-400 scale-110'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                  style={{ backgroundColor: color }}
                  disabled={isLoading}
                />
              ))}
            </div>
          </div>

          {/* Preview */}
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
            <h4 className="text-sm font-medium text-gray-700 mb-3 flex items-center space-x-2">
              <Target className="w-4 h-4" />
              <span>Preview</span>
            </h4>
            <div className="bg-white rounded-lg p-4 border-l-4" style={{ borderLeftColor: formData.color }}>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center space-x-3">
                  <div 
                    className="w-10 h-10 rounded-full flex items-center justify-center text-white font-medium"
                    style={{ backgroundColor: formData.color }}
                  >
                    {getCategoryIcon(formData.category)}
                  </div>
                  <div>
                    <h5 className="font-semibold text-gray-900">
                      {formData.name || 'Your Habit Name'}
                    </h5>
                    <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${getCategoryColor(formData.category)}`}>
                      {formData.category}
                    </span>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold text-gray-900">0</div>
                  <div className="text-xs text-gray-500">day streak</div>
                </div>
              </div>
              
              {formData.description && (
                <p className="text-sm text-gray-600 mt-3">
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
              {isLoading ? 'Saving...' : habit ? 'Update Habit' : 'Create Habit'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}