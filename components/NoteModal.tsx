'use client'

import { useState, useEffect } from 'react'
import { X, BookOpen, Type, AlignLeft } from 'lucide-react'

interface Note {
  _id?: string
  title: string
  content: string
  category: 'Personal' | 'Professional' | 'Love'
}

interface NoteModalProps {
  isOpen: boolean
  onClose: () => void
  onSave: (note: Omit<Note, '_id'>) => Promise<void>
  note?: Note
  title: string
}

export default function NoteModal({ isOpen, onClose, onSave, note, title }: NoteModalProps) {
  const [formData, setFormData] = useState<Omit<Note, '_id'>>({
    title: '',
    content: '',
    category: 'Personal'
  })
  const [isLoading, setIsLoading] = useState(false)
  const [errors, setErrors] = useState<{ [key: string]: string }>({})
  const [wordCount, setWordCount] = useState(0)
  const [charCount, setCharCount] = useState(0)

  // Initialize form with note data when editing
  useEffect(() => {
    if (note) {
      setFormData({
        title: note.title || '',
        content: note.content || '',
        category: note.category || 'Personal'
      })
    } else {
      // Reset form for new note
      setFormData({
        title: '',
        content: '',
        category: 'Personal'
      })
    }
    setErrors({})
  }, [note, isOpen])

  // Update word and character counts
  useEffect(() => {
    const words = formData.content.trim().split(/\s+/).filter(word => word.length > 0)
    setWordCount(words.length)
    setCharCount(formData.content.length)
  }, [formData.content])

  const validateForm = () => {
    const newErrors: { [key: string]: string } = {}
    
    if (!formData.title.trim()) {
      newErrors.title = 'Title is required'
    } else if (formData.title.length > 100) {
      newErrors.title = 'Title must be less than 100 characters'
    }
    
    if (!formData.content.trim()) {
      newErrors.content = 'Content is required'
    } else if (formData.content.length < 10) {
      newErrors.content = 'Content must be at least 10 characters'
    } else if (formData.content.length > 10000) {
      newErrors.content = 'Content must be less than 10,000 characters'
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
      console.error('Failed to save note:', error)
      setErrors({ submit: 'Failed to save note. Please try again.' })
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
        return '📝'
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center space-x-3">
            <BookOpen className="w-6 h-6 text-blue-600" />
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

          {/* Category */}
          <div>
            <label htmlFor="category" className="block text-sm font-medium text-gray-700 mb-2">
              Category
            </label>
            <div className="flex space-x-2">
              {['Personal', 'Professional', 'Love'].map((categoryOption) => (
                <button
                  key={categoryOption}
                  type="button"
                  onClick={() => handleChange('category', categoryOption as Note['category'])}
                  className={`flex-1 px-4 py-3 rounded-lg border-2 transition-all ${
                    formData.category === categoryOption
                      ? getCategoryColor(categoryOption)
                      : 'bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100'
                  }`}
                  disabled={isLoading}
                >
                  <div className="text-center">
                    <div className="text-lg mb-1">{getCategoryIcon(categoryOption)}</div>
                    <span className="text-sm font-medium">{categoryOption}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Title */}
          <div>
            <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-2">
              <div className="flex items-center space-x-2">
                <Type className="w-4 h-4" />
                <span>Title *</span>
              </div>
            </label>
            <input
              type="text"
              id="title"
              value={formData.title}
              onChange={(e) => handleChange('title', e.target.value)}
              placeholder="Enter note title..."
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

          {/* Content */}
          <div>
            <label htmlFor="content" className="block text-sm font-medium text-gray-700 mb-2">
              <div className="flex items-center space-x-2">
                <AlignLeft className="w-4 h-4" />
                <span>Content *</span>
              </div>
            </label>
            <textarea
              id="content"
              value={formData.content}
              onChange={(e) => handleChange('content', e.target.value)}
              placeholder="Write your note here..."
              rows={12}
              maxLength={10000}
              className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none ${
                errors.content ? 'border-red-300' : 'border-gray-300'
              }`}
              disabled={isLoading}
            />
            <div className="flex justify-between mt-1">
              {errors.content && (
                <p className="text-sm text-red-600">{errors.content}</p>
              )}
              <div className="text-xs text-gray-500 ml-auto space-x-4">
                <span>Words: {wordCount}</span>
                <span>Characters: {charCount}/10,000</span>
              </div>
            </div>
          </div>

          {/* Preview */}
          {formData.title || formData.content ? (
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
              <h4 className="text-sm font-medium text-gray-700 mb-3 flex items-center space-x-2">
                <BookOpen className="w-4 h-4" />
                <span>Preview</span>
              </h4>
              <div className="bg-white rounded-lg p-4 border">
                <div className="flex items-center justify-between mb-2">
                  <h5 className="font-semibold text-gray-900">
                    {formData.title || 'Note Title'}
                  </h5>
                  <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${getCategoryColor(formData.category)}`}>
                    <span className="mr-1">{getCategoryIcon(formData.category)}</span>
                    {formData.category}
                  </span>
                </div>
                
                {formData.content && (
                  <div className="text-sm text-gray-600 whitespace-pre-wrap max-h-32 overflow-y-auto">
                    {formData.content}
                  </div>
                )}
                
                <div className="text-xs text-gray-500 mt-2 pt-2 border-t border-gray-100">
                  {wordCount} words • {charCount} characters
                </div>
              </div>
            </div>
          ) : null}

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
              {isLoading ? 'Saving...' : note ? 'Update Note' : 'Create Note'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}