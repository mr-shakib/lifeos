import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import clientPromise from '@/lib/mongodb'
import { ObjectId } from 'mongodb'

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession()
    
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { habitId, date, completed } = await request.json()
    
    // Validate required fields
    if (!habitId || !date || typeof completed !== 'boolean') {
      return NextResponse.json(
        { error: 'Habit ID, date, and completion status are required' },
        { status: 400 }
      )
    }

    // Validate ObjectId
    if (!ObjectId.isValid(habitId)) {
      return NextResponse.json({ error: 'Invalid habit ID' }, { status: 400 })
    }

    // Validate date format (YYYY-MM-DD)
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/
    if (!dateRegex.test(date)) {
      return NextResponse.json(
        { error: 'Invalid date format. Use YYYY-MM-DD' },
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

    // Verify habit belongs to user
    const habit = await db.collection('habits').findOne({
      _id: new ObjectId(habitId),
      userId: user._id.toString(),
      isActive: { $ne: false }
    })

    if (!habit) {
      return NextResponse.json({ error: 'Habit not found' }, { status: 404 })
    }

    // Check if completion record already exists
    const existingCompletion = await db.collection('habitCompletions').findOne({
      habitId,
      userId: user._id.toString(),
      date
    })

    if (existingCompletion) {
      // Update existing record
      const result = await db.collection('habitCompletions').updateOne(
        {
          habitId,
          userId: user._id.toString(),
          date
        },
        {
          $set: {
            completed,
            completedAt: completed ? new Date() : null,
            updatedAt: new Date()
          }
        }
      )

      if (result.matchedCount === 0) {
        return NextResponse.json(
          { error: 'Failed to update completion' },
          { status: 500 }
        )
      }
    } else {
      // Create new completion record
      const completionRecord = {
        habitId,
        userId: user._id.toString(),
        date,
        completed,
        completedAt: completed ? new Date() : null,
        createdAt: new Date(),
        updatedAt: new Date()
      }

      await db.collection('habitCompletions').insertOne(completionRecord)
    }

    // Calculate updated streak for the habit
    const currentStreak = await calculateCurrentStreak(db, habitId, user._id.toString())
    const longestStreak = await calculateLongestStreak(db, habitId, user._id.toString())

    return NextResponse.json({
      message: 'Habit completion updated successfully',
      completed,
      currentStreak,
      longestStreak
    })
  } catch (error) {
    console.error('POST /api/habits/completions error:', error)
    return NextResponse.json(
      { error: 'Failed to update habit completion' },
      { status: 500 }
    )
  }
}

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession()
    
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const habitId = searchParams.get('habitId')
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')

    const client = await clientPromise
    const db = client.db()
    
    // Get user by email
    const user = await db.collection('users').findOne({ email: session.user.email })
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Build query
    const query: any = {
      userId: user._id.toString()
    }

    if (habitId) {
      if (!ObjectId.isValid(habitId)) {
        return NextResponse.json({ error: 'Invalid habit ID' }, { status: 400 })
      }
      query.habitId = habitId
    }

    if (startDate && endDate) {
      query.date = {
        $gte: startDate,
        $lte: endDate
      }
    }

    // Get completions
    const completions = await db.collection('habitCompletions')
      .find(query)
      .sort({ date: -1 })
      .toArray()

    return NextResponse.json(completions)
  } catch (error) {
    console.error('GET /api/habits/completions error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch habit completions' },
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
  for (let i = 0; i < 365; i++) { // Limit to 1 year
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