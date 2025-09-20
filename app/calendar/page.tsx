'use client'

import { useSession } from 'next-auth/react'
import { useState, useEffect } from 'react'
import { 
  PlusIcon, 
  Calendar as CalendarIcon, 
  ChevronLeftIcon, 
  ChevronRightIcon,
  MoreHorizontalIcon,
  EditIcon,
  TrashIcon,
  FilterIcon,
  Clock,
  MapPin,
  UserIcon,
  BriefcaseIcon,
  HeartIcon
} from 'lucide-react'
import EventModal from '@/components/EventModal'

interface Event {
  _id: string
  title: string
  description: string
  category: 'Personal' | 'Professional' | 'Love'
  date: string
  time: string | null
  location: string
  allDay: boolean
  createdAt: string
  updatedAt: string
}

export default function CalendarPage() {
  const { data: session, status } = useSession()
  const [events, setEvents] = useState<Event[]>([])
  const [loading, setLoading] = useState(true)
  const [currentDate, setCurrentDate] = useState(new Date())
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'Personal' | 'Professional' | 'Love'>('all')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingEvent, setEditingEvent] = useState<Event | undefined>()
  const [deletingEventId, setDeletingEventId] = useState<string | null>(null)
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null)

  // Fetch events from API
  const fetchEvents = async () => {
    try {
      const response = await fetch('/api/events')
      if (response.ok) {
        const data = await response.json()
        setEvents(data)
      } else {
        console.error('Failed to fetch events')
      }
    } catch (error) {
      console.error('Error fetching events:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (session) {
      fetchEvents()
    }
  }, [session])

  // Create new event
  const handleCreateEvent = async (eventData: Omit<Event, '_id' | 'createdAt' | 'updatedAt'>) => {
    try {
      const response = await fetch('/api/events', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(eventData),
      })

      if (response.ok) {
        await fetchEvents() // Refresh events list
        setIsModalOpen(false)
        setSelectedDate(null)
      } else {
        throw new Error('Failed to create event')
      }
    } catch (error) {
      console.error('Error creating event:', error)
      throw error
    }
  }

  // Update event
  const handleUpdateEvent = async (eventData: Omit<Event, '_id' | 'createdAt' | 'updatedAt'>) => {
    if (!editingEvent) return

    try {
      const response = await fetch(`/api/events/${editingEvent._id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(eventData),
      })

      if (response.ok) {
        await fetchEvents() // Refresh events list
        setEditingEvent(undefined)
        setIsModalOpen(false)
      } else {
        throw new Error('Failed to update event')
      }
    } catch (error) {
      console.error('Error updating event:', error)
      throw error
    }
  }

  // Delete event
  const handleDeleteEvent = async (eventId: string) => {
    setDeletingEventId(eventId)
    try {
      const response = await fetch(`/api/events/${eventId}`, {
        method: 'DELETE',
      })

      if (response.ok) {
        await fetchEvents() // Refresh events list
      } else {
        throw new Error('Failed to delete event')
      }
    } catch (error) {
      console.error('Error deleting event:', error)
    } finally {
      setDeletingEventId(null)
    }
  }

  // Calendar helper functions
  const getDaysInMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()
  }

  const getFirstDayOfMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth(), 1).getDay()
  }

  const formatMonthYear = (date: Date) => {
    return date.toLocaleDateString('en-US', { 
      month: 'long', 
      year: 'numeric' 
    })
  }

  const navigateMonth = (direction: 'prev' | 'next') => {
    setCurrentDate(prevDate => {
      const newDate = new Date(prevDate)
      if (direction === 'prev') {
        newDate.setMonth(newDate.getMonth() - 1)
      } else {
        newDate.setMonth(newDate.getMonth() + 1)
      }
      return newDate
    })
  }

  const goToToday = () => {
    setCurrentDate(new Date())
  }

  const isToday = (day: number) => {
    const today = new Date()
    return (
      currentDate.getFullYear() === today.getFullYear() &&
      currentDate.getMonth() === today.getMonth() &&
      day === today.getDate()
    )
  }

  const getDateString = (day: number) => {
    const year = currentDate.getFullYear()
    const month = String(currentDate.getMonth() + 1).padStart(2, '0')
    const dayStr = String(day).padStart(2, '0')
    return `${year}-${month}-${dayStr}`
  }

  const getEventsForDate = (day: number) => {
    const dateString = getDateString(day)
    const filteredEvents = events.filter(event => {
      const categoryMatch = categoryFilter === 'all' || event.category === categoryFilter
      const dateMatch = event.date === dateString
      return categoryMatch && dateMatch
    })
    
    return filteredEvents.sort((a, b) => {
      // All-day events first, then by time
      if (a.allDay && !b.allDay) return -1
      if (!a.allDay && b.allDay) return 1
      if (a.allDay && b.allDay) return 0
      if (!a.time || !b.time) return 0
      return a.time.localeCompare(b.time)
    })
  }

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'Personal':
        return {
          bg: 'bg-green-100',
          border: 'border-green-300',
          text: 'text-green-800',
          dot: 'bg-green-500'
        }
      case 'Professional':
        return {
          bg: 'bg-blue-100',
          border: 'border-blue-300',
          text: 'text-blue-800',
          dot: 'bg-blue-500'
        }
      case 'Love':
        return {
          bg: 'bg-pink-100',
          border: 'border-pink-300',
          text: 'text-pink-800',
          dot: 'bg-pink-500'
        }
      default:
        return {
          bg: 'bg-gray-100',
          border: 'border-gray-300',
          text: 'text-gray-800',
          dot: 'bg-gray-500'
        }
    }
  }

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'Personal':
        return <UserIcon className="w-3 h-3" />
      case 'Professional':
        return <BriefcaseIcon className="w-3 h-3" />
      case 'Love':
        return <HeartIcon className="w-3 h-3" />
      default:
        return <UserIcon className="w-3 h-3" />
    }
  }

  const formatTime = (time: string | null) => {
    if (!time) return ''
    const [hours, minutes] = time.split(':')
    const hour = parseInt(hours, 10)
    const ampm = hour >= 12 ? 'PM' : 'AM'
    const displayHour = hour % 12 || 12
    return `${displayHour}:${minutes} ${ampm}`
  }

  // Generate calendar days
  const generateCalendarDays = () => {
    const daysInMonth = getDaysInMonth(currentDate)
    const firstDay = getFirstDayOfMonth(currentDate)
    const days = []

    // Add empty cells for days before the first day of the month
    for (let i = 0; i < firstDay; i++) {
      days.push(null)
    }

    // Add days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      days.push(day)
    }

    return days
  }

  const handleDateClick = (day: number | null) => {
    if (!day) return
    
    const dateString = getDateString(day)
    setSelectedDate(dateString)
    setEditingEvent(undefined)
    setIsModalOpen(true)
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
        <CalendarIcon className="w-16 h-16 text-gray-300 mx-auto mb-4" />
        <h2 className="text-xl font-semibold text-gray-900 mb-2">Sign in to manage your calendar</h2>
        <p className="text-gray-600">Please sign in to create and view your events.</p>
      </div>
    )
  }

  const calendarDays = generateCalendarDays()

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Calendar</h1>
          <p className="text-gray-600 mt-1">Manage your events and schedule</p>
        </div>
        <button 
          onClick={() => {
            setEditingEvent(undefined)
            setSelectedDate(null)
            setIsModalOpen(true)
          }}
          className="mt-4 sm:mt-0 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 flex items-center space-x-2 transition-colors"
        >
          <PlusIcon className="w-4 h-4" />
          <span>Add Event</span>
        </button>
      </div>

      {/* Calendar Navigation and Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        {/* Calendar Navigation */}
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <button
              onClick={() => navigateMonth('prev')}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <ChevronLeftIcon className="w-5 h-5 text-gray-600" />
            </button>
            
            <h2 className="text-xl font-semibold text-gray-900 min-w-[200px] text-center">
              {formatMonthYear(currentDate)}
            </h2>
            
            <button
              onClick={() => navigateMonth('next')}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <ChevronRightIcon className="w-5 h-5 text-gray-600" />
            </button>
          </div>
          
          <button
            onClick={goToToday}
            className="px-3 py-1 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm font-medium text-gray-700 transition-colors"
          >
            Today
          </button>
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
      </div>

      {/* Calendar Grid */}
      <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
        {/* Days of Week Header */}
        <div className="grid grid-cols-7 border-b border-gray-200">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
            <div key={day} className="p-4 text-center text-sm font-semibold text-gray-900 bg-gray-50">
              {day}
            </div>
          ))}
        </div>

        {/* Calendar Days */}
        <div className="grid grid-cols-7">
          {calendarDays.map((day, index) => {
            const dayEvents = day ? getEventsForDate(day) : []
            const isCurrentDay = day && isToday(day)
            
            return (
              <div
                key={index}
                className={`min-h-[120px] p-2 border-b border-r border-gray-200 ${
                  day ? 'cursor-pointer hover:bg-gray-50' : 'bg-gray-50'
                } ${isCurrentDay ? 'bg-blue-50 border-blue-200' : ''}`}
                onClick={() => handleDateClick(day)}
              >
                {day && (
                  <>
                    {/* Day Number */}
                    <div className={`text-sm font-semibold mb-1 ${
                      isCurrentDay 
                        ? 'text-blue-600' 
                        : 'text-gray-900'
                    }`}>
                      {day}
                      {isCurrentDay && (
                        <div className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-xs font-bold mt-1">
                          {day}
                        </div>
                      )}
                    </div>

                    {/* Events */}
                    <div className="space-y-1">
                      {dayEvents.slice(0, 3).map((event) => {
                        const colors = getCategoryColor(event.category)
                        const isDeleting = deletingEventId === event._id
                        
                        return (
                          <div
                            key={event._id}
                            className={`text-xs p-1 rounded border ${colors.bg} ${colors.border} ${colors.text} relative group`}
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex items-center space-x-1 flex-1 min-w-0">
                                <div className={`w-2 h-2 rounded-full ${colors.dot} flex-shrink-0`} />
                                <span className="font-medium truncate">
                                  {event.title}
                                </span>
                              </div>
                              
                              <div className="relative opacity-0 group-hover:opacity-100 transition-opacity">
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    setActiveDropdown(activeDropdown === event._id ? null : event._id)
                                  }}
                                  className="p-1 hover:bg-white hover:bg-opacity-50 rounded transition-colors"
                                  disabled={isDeleting}
                                >
                                  <MoreHorizontalIcon className="w-3 h-3" />
                                </button>

                                {activeDropdown === event._id && (
                                  <div className="absolute right-0 top-6 bg-white border border-gray-200 rounded-lg shadow-lg z-20 min-w-[100px]">
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation()
                                        setEditingEvent(event)
                                        setIsModalOpen(true)
                                        setActiveDropdown(null)
                                      }}
                                      className="flex items-center space-x-2 px-3 py-2 text-xs text-gray-700 hover:bg-gray-50 w-full text-left"
                                    >
                                      <EditIcon className="w-3 h-3" />
                                      <span>Edit</span>
                                    </button>
                                    
                                    <div className="border-t border-gray-100">
                                      <button
                                        onClick={(e) => {
                                          e.stopPropagation()
                                          handleDeleteEvent(event._id)
                                          setActiveDropdown(null)
                                        }}
                                        className="flex items-center space-x-2 px-3 py-2 text-xs text-red-600 hover:bg-red-50 w-full text-left"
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
                            
                            {!event.allDay && event.time && (
                              <div className="flex items-center space-x-1 mt-1 opacity-75">
                                <Clock className="w-2 h-2" />
                                <span className="text-[10px]">
                                  {formatTime(event.time)}
                                </span>
                              </div>
                            )}
                            
                            {event.location && (
                              <div className="flex items-center space-x-1 mt-1 opacity-75">
                                <MapPin className="w-2 h-2" />
                                <span className="text-[10px] truncate">
                                  {event.location}
                                </span>
                              </div>
                            )}
                          </div>
                        )
                      })}
                      
                      {dayEvents.length > 3 && (
                        <div className="text-xs text-gray-500 font-medium">
                          +{dayEvents.length - 3} more
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* Event Modal */}
      <EventModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false)
          setEditingEvent(undefined)
          setSelectedDate(null)
          setActiveDropdown(null)
        }}
        onSave={editingEvent ? handleUpdateEvent : handleCreateEvent}
        event={editingEvent}
        selectedDate={selectedDate || undefined}
        title={editingEvent ? 'Edit Event' : 'Create New Event'}
      />

      {/* Click outside to close dropdown */}
      {activeDropdown && (
        <div 
          className="fixed inset-0 z-10"
          onClick={() => setActiveDropdown(null)}
        />
      )}
    </div>
  )
}