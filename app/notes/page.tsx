'use client'

import { useSession } from 'next-auth/react'
import { useState, useEffect } from 'react'
import { 
  PlusIcon, 
  SearchIcon, 
  StickyNoteIcon, 
  BookOpenIcon, 
  HeartIcon, 
  BriefcaseIcon, 
  UserIcon,
  MoreHorizontalIcon,
  EditIcon,
  TrashIcon,
  FilterIcon,
  CalendarIcon,
  TypeIcon,
  AlignLeftIcon
} from 'lucide-react'
import NoteModal from '@/components/NoteModal'

interface Note {
  _id: string
  title: string
  content: string
  category: 'Personal' | 'Professional' | 'Love'
  createdAt: string
  updatedAt: string
}

export default function NotesPage() {
  const { data: session, status } = useSession()
  const [notes, setNotes] = useState<Note[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'Personal' | 'Professional' | 'Love'>('all')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingNote, setEditingNote] = useState<Note | undefined>()
  const [deletingNoteId, setDeletingNoteId] = useState<string | null>(null)
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null)

  // Fetch notes from API
  const fetchNotes = async () => {
    try {
      const response = await fetch('/api/notes')
      if (response.ok) {
        const data = await response.json()
        setNotes(data)
      } else {
        console.error('Failed to fetch notes')
      }
    } catch (error) {
      console.error('Error fetching notes:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (session) {
      fetchNotes()
    }
  }, [session])

  // Create new note
  const handleCreateNote = async (noteData: Omit<Note, '_id' | 'createdAt' | 'updatedAt'>) => {
    try {
      const response = await fetch('/api/notes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(noteData),
      })

      if (response.ok) {
        await fetchNotes() // Refresh notes list
        setIsModalOpen(false)
      } else {
        throw new Error('Failed to create note')
      }
    } catch (error) {
      console.error('Error creating note:', error)
      throw error
    }
  }

  // Update note
  const handleUpdateNote = async (noteData: Omit<Note, '_id' | 'createdAt' | 'updatedAt'>) => {
    if (!editingNote) return

    try {
      const response = await fetch(`/api/notes/${editingNote._id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(noteData),
      })

      if (response.ok) {
        await fetchNotes() // Refresh notes list
        setEditingNote(undefined)
        setIsModalOpen(false)
      } else {
        throw new Error('Failed to update note')
      }
    } catch (error) {
      console.error('Error updating note:', error)
      throw error
    }
  }

  // Delete note
  const handleDeleteNote = async (noteId: string) => {
    setDeletingNoteId(noteId)
    try {
      const response = await fetch(`/api/notes/${noteId}`, {
        method: 'DELETE',
      })

      if (response.ok) {
        await fetchNotes() // Refresh notes list
      } else {
        throw new Error('Failed to delete note')
      }
    } catch (error) {
      console.error('Error deleting note:', error)
    } finally {
      setDeletingNoteId(null)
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

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'Personal':
        return <UserIcon className="w-4 h-4" />
      case 'Professional':
        return <BriefcaseIcon className="w-4 h-4" />
      case 'Love':
        return <HeartIcon className="w-4 h-4" />
      default:
        return <StickyNoteIcon className="w-4 h-4" />
    }
  }

  const truncateContent = (content: string, maxLength: number = 150) => {
    if (content.length <= maxLength) return content
    return content.substring(0, maxLength) + '...'
  }

  const getWordCount = (content: string) => {
    return content.trim().split(/\s+/).filter(word => word.length > 0).length
  }

  const filteredNotes = notes.filter(note => {
    const matchesSearch = note.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         note.content.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesCategory = categoryFilter === 'all' || note.category === categoryFilter
    return matchesSearch && matchesCategory
  })

  const noteStats = {
    total: notes.length,
    personal: notes.filter(n => n.category === 'Personal').length,
    professional: notes.filter(n => n.category === 'Professional').length,
    love: notes.filter(n => n.category === 'Love').length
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
        <StickyNoteIcon className="w-16 h-16 text-gray-300 mx-auto mb-4" />
        <h2 className="text-xl font-semibold text-gray-900 mb-2">Sign in to access your notes</h2>
        <p className="text-gray-600">Please sign in to view and manage your notes.</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Notes & Journal</h1>
          <p className="text-gray-600 mt-1">Capture your thoughts, ideas, and memories</p>
        </div>
        <button 
          onClick={() => {
            setEditingNote(undefined)
            setIsModalOpen(true)
          }}
          className="mt-4 sm:mt-0 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 flex items-center space-x-2 transition-colors"
        >
          <PlusIcon className="w-4 h-4" />
          <span>New Note</span>
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-lg shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Notes</p>
              <p className="text-2xl font-bold text-gray-900">{noteStats.total}</p>
            </div>
            <StickyNoteIcon className="w-8 h-8 text-gray-600" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-lg shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Personal</p>
              <p className="text-2xl font-bold text-green-600">{noteStats.personal}</p>
            </div>
            <UserIcon className="w-8 h-8 text-green-600" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-lg shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Professional</p>
              <p className="text-2xl font-bold text-blue-600">{noteStats.professional}</p>
            </div>
            <BriefcaseIcon className="w-8 h-8 text-blue-600" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-lg shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Love</p>
              <p className="text-2xl font-bold text-pink-600">{noteStats.love}</p>
            </div>
            <HeartIcon className="w-8 h-8 text-pink-600" />
          </div>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1 relative">
          <SearchIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
          <input
            type="text"
            placeholder="Search notes..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>
        
        <div className="flex items-center space-x-2">
          <FilterIcon className="w-4 h-4 text-gray-500" />
          <span className="text-sm font-medium text-gray-700">Category:</span>
          <div className="flex space-x-1">
            {['all', 'Personal', 'Professional', 'Love'].map((categoryOption) => (
              <button
                key={categoryOption}
                onClick={() => setCategoryFilter(categoryOption as any)}
                className={`px-3 py-1 rounded-lg text-sm font-medium transition-colors ${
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
      </div>

      {/* Notes Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredNotes.map((note) => {
          const colors = getCategoryColor(note.category)
          const isDeleting = deletingNoteId === note._id
          const wordCount = getWordCount(note.content)
          
          return (
            <div key={note._id} className={`bg-white rounded-lg shadow-sm border-l-4 ${colors.accent} hover:shadow-md transition-all duration-200 group relative`}>
              <div className="p-5">
                {/* Note Header */}
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center space-x-2">
                    <span className={colors.icon}>{getCategoryIcon(note.category)}</span>
                    <span className={`text-xs px-2 py-1 rounded-full font-medium ${colors.text} ${colors.bg}`}>
                      {note.category}
                    </span>
                  </div>
                  
                  {/* Actions Dropdown */}
                  <div className="relative">
                    <button
                      onClick={() => setActiveDropdown(activeDropdown === note._id ? null : note._id)}
                      className="p-1 hover:bg-gray-100 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                      disabled={isDeleting}
                    >
                      <MoreHorizontalIcon className="w-4 h-4 text-gray-500" />
                    </button>

                    {activeDropdown === note._id && (
                      <div className="absolute right-0 top-8 bg-white border border-gray-200 rounded-lg shadow-lg z-10 min-w-[120px]">
                        <button
                          onClick={() => {
                            setEditingNote(note)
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
                              handleDeleteNote(note._id)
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

                {/* Note Title */}
                <h3 className="font-semibold text-gray-900 mb-2 line-clamp-2 group-hover:text-blue-600 transition-colors">
                  {note.title}
                </h3>

                {/* Note Content Preview */}
                <p className="text-sm text-gray-600 mb-4 line-clamp-4 leading-relaxed whitespace-pre-wrap">
                  {truncateContent(note.content)}
                </p>

                {/* Note Footer */}
                <div className="flex items-center justify-between text-xs text-gray-500 border-t pt-3">
                  <div className="flex items-center space-x-3">
                    <span>{wordCount} words</span>
                    <span>•</span>
                    <div className="flex items-center space-x-1">
                      <CalendarIcon className="w-3 h-3" />
                      <span>
                        {new Date(note.updatedAt).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric'
                        })}
                      </span>
                    </div>
                  </div>
                  
                  <button
                    onClick={() => {
                      setEditingNote(note)
                      setIsModalOpen(true)
                    }}
                    className="text-blue-600 hover:text-blue-800 font-medium opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    Read More
                  </button>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Empty State */}
      {filteredNotes.length === 0 && !loading && (
        <div className="text-center py-12">
          {searchTerm || categoryFilter !== 'all' ? (
            <>
              <SearchIcon className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No notes found</h3>
              <p className="text-gray-600 mb-6">
                {searchTerm 
                  ? `No notes match "${searchTerm}"`
                  : `No ${categoryFilter} notes found`
                }
              </p>
              <button
                onClick={() => {
                  setSearchTerm('')
                  setCategoryFilter('all')
                }}
                className="text-blue-600 hover:text-blue-800 font-medium"
              >
                Clear filters
              </button>
            </>
          ) : (
            <>
              <BookOpenIcon className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No notes yet</h3>
              <p className="text-gray-600 mb-6">Start capturing your thoughts and ideas!</p>
              <button
                onClick={() => {
                  setEditingNote(undefined)
                  setIsModalOpen(true)
                }}
                className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 flex items-center space-x-2 mx-auto transition-colors"
              >
                <PlusIcon className="w-4 h-4" />
                <span>Create Your First Note</span>
              </button>
            </>
          )}
        </div>
      )}

      {/* Quick Note Ideas for empty state */}
      {notes.length === 0 && !loading && (
        <div className="mt-8">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Get started with these ideas:</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-green-50 border border-green-200 p-4 rounded-lg">
              <div className="flex items-center space-x-2 mb-2">
                <UserIcon className="w-4 h-4 text-green-600" />
                <h4 className="font-medium text-green-900">Personal Journal</h4>
              </div>
              <p className="text-sm text-green-700">Daily reflections, goals, gratitude, mood tracking</p>
            </div>
            
            <div className="bg-blue-50 border border-blue-200 p-4 rounded-lg">
              <div className="flex items-center space-x-2 mb-2">
                <BriefcaseIcon className="w-4 h-4 text-blue-600" />
                <h4 className="font-medium text-blue-900">Work Notes</h4>
              </div>
              <p className="text-sm text-blue-700">Meeting notes, project ideas, learning materials, career plans</p>
            </div>
            
            <div className="bg-pink-50 border border-pink-200 p-4 rounded-lg">
              <div className="flex items-center space-x-2 mb-2">
                <HeartIcon className="w-4 h-4 text-pink-600" />
                <h4 className="font-medium text-pink-900">Love & Relationships</h4>
              </div>
              <p className="text-sm text-pink-700">Date memories, relationship milestones, love letters, couple goals</p>
            </div>
          </div>
        </div>
      )}

      {/* Note Modal */}
      <NoteModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false)
          setEditingNote(undefined)
          setActiveDropdown(null)
        }}
        onSave={editingNote ? handleUpdateNote : handleCreateNote}
        note={editingNote}
        title={editingNote ? 'Edit Note' : 'Create New Note'}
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