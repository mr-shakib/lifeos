import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import clientPromise from '@/lib/mongodb'
import { ObjectId } from 'mongodb'

export async function GET() {
  try {
    const session = await getServerSession()
    
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const client = await clientPromise
    const db = client.db()
    
    // Get user by email
    const user = await db.collection('users').findOne({ email: session.user.email })
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Get all active habits for this user
    const habits = await db.collection('habits')
      .find({ 
        userId: user._id.toString(),
        isActive: { $ne: false }
      })
      .sort({ createdAt: -1 })
      .toArray()

    // Get today's date for completion status
    const today = new Date().toISOString().split('T')[0]
    
    // Get today's completions for all habits
    const completions = await db.collection('habitCompletions')
      .find({
        userId: user._id.toString(),
        date: today
      })
      .toArray()

    // Create a map for quick lookup
    const completionsMap = new Map()
    completions.forEach(completion => {
      completionsMap.set(completion.habitId, completion.completed)
    })

    // Calculate streaks for each habit
    const habitsWithStats = await Promise.all(habits.map(async (habit) => {
      const currentStreak = await calculateCurrentStreak(db, habit._id.toString(), user._id.toString())
      const longestStreak = await calculateLongestStreak(db, habit._id.toString(), user._id.toString())
      const totalCompletions = await db.collection('habitCompletions')
        .countDocuments({
          habitId: habit._id.toString(),
          userId: user._id.toString(),
          completed: true
        })

      return {
        ...habit,
        todayCompleted: completionsMap.get(habit._id.toString()) || false,
        currentStreak,
        longestStreak,
        totalCompletions
      }
    }))

    return NextResponse.json(habitsWithStats)
  } catch (error) {
    console.error('GET /api/habits error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch habits' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession()
    
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { name, description, category, color } = await request.json()
    
    // Validate required fields
    if (!name || !category) {
      return NextResponse.json(
        { error: 'Name and category are required' },
        { status: 400 }
      )
    }

    // Validate category
    if (!['Personal', 'Professional', 'Love'].includes(category)) {
      return NextResponse.json(
        { error: 'Invalid category' },
        { status: 400 }
      )
    }

    const client = await clientPromise
    const db = client.db()
    
    // Get user by email
    const user = await db.collection('users').findOne({ email: session.user.email })
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Create new habit
    const newHabit = {
      name: name.trim(),
      description: description?.trim() || '',
      category,
      color: color || getDefaultColor(category),
      userId: user._id.toString(),
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date()
    }

    const result = await db.collection('habits').insertOne(newHabit)
    
    // Return the created habit with stats
    const createdHabit = {
      _id: result.insertedId,
      ...newHabit,
      todayCompleted: false,
      currentStreak: 0,
      longestStreak: 0,
      totalCompletions: 0
    }

    return NextResponse.json(createdHabit, { status: 201 })
  } catch (error) {
    console.error('POST /api/habits error:', error)
    return NextResponse.json(
      { error: 'Failed to create habit' },
      { status: 500 }
    )
  }
}

// Helper function to calculate current streak
async function calculateCurrentStreak(db: any, habitId: string, userId: string): Promise<number> {
  const today = new Date()
  let streak = 0
  let currentDate = new Date(today)

  // Check if today is completed, if not, start from yesterday
  const todayStr = today.toISOString().split('T')[0]
  const todayCompletion = await db.collection('habitCompletions').findOne({
    habitId,
    userId,
    date: todayStr,
    completed: true
  })

  if (!todayCompletion) {
    currentDate.setDate(currentDate.getDate() - 1)
  }

  // Count consecutive completed days backwards
  for (let i = 0; i < 100; i++) { // Limit to prevent infinite loops
    const dateStr = currentDate.toISOString().split('T')[0]
    const completion = await db.collection('habitCompletions').findOne({
      habitId,
      userId,
      date: dateStr,
      completed: true
    })

    if (completion) {
      streak++
      currentDate.setDate(currentDate.getDate() - 1)
    } else {
      break
    }
  }

  return streak
}

// Helper function to calculate longest streak
async function calculateLongestStreak(db: any, habitId: string, userId: string): Promise<number> {
  const completions = await db.collection('habitCompletions')
    .find({
      habitId,
      userId,
      completed: true
    })
    .sort({ date: 1 })
    .toArray()

  if (completions.length === 0) return 0

  let longestStreak = 0
  let currentStreak = 0
  let previousDate: Date | null = null

  for (const completion of completions) {
    const currentDate = new Date(completion.date)
    
    if (previousDate) {
      const dayDiff = Math.floor((currentDate.getTime() - previousDate.getTime()) / (1000 * 60 * 60 * 24))
      
      if (dayDiff === 1) {
        // Consecutive day
        currentStreak++
      } else {
        // Not consecutive, start new streak
        longestStreak = Math.max(longestStreak, currentStreak)
        currentStreak = 1
      }
    } else {
      currentStreak = 1
    }
    
    previousDate = currentDate
  }

  return Math.max(longestStreak, currentStreak)
}

// Helper function to get default color based on category
function getDefaultColor(category: string): string {
  switch (category) {
    case 'Personal':
      return '#10b981' // green-500
    case 'Professional':
      return '#3b82f6' // blue-500
    case 'Love':
      return '#ec4899' // pink-500
    default:
      return '#6b7280' // gray-500
  }
}