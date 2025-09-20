import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import clientPromise from '@/lib/mongodb'
import { ObjectId } from 'mongodb'

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession()
    
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { name, description, category, color } = await request.json()
    const habitId = params.id

    // Validate ObjectId
    if (!ObjectId.isValid(habitId)) {
      return NextResponse.json({ error: 'Invalid habit ID' }, { status: 400 })
    }

    // Validate required fields
    if (!name || !category) {
      return NextResponse.json(
        { error: 'Name and category are required' },
        { status: 400 }
      )
    }

    // Validate category
    if (!['Personal', 'Professional', 'Love'].includes(category)) {
      return NextResponse.json({ error: 'Invalid category' }, { status: 400 })
    }

    const client = await clientPromise
    const db = client.db()
    
    // Get user by email
    const user = await db.collection('users').findOne({ email: session.user.email })
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Update the habit (only if it belongs to the current user)
    const updateData = {
      name: name.trim(),
      description: description?.trim() || '',
      category,
      color: color || getDefaultColor(category),
      updatedAt: new Date()
    }

    const result = await db.collection('habits').updateOne(
      { 
        _id: new ObjectId(habitId),
        userId: user._id.toString()
      },
      { $set: updateData }
    )

    if (result.matchedCount === 0) {
      return NextResponse.json({ error: 'Habit not found' }, { status: 404 })
    }

    // Get the updated habit with stats
    const updatedHabit = await db.collection('habits').findOne({
      _id: new ObjectId(habitId)
    })

    // Add current stats
    const today = new Date().toISOString().split('T')[0]
    const todayCompletion = await db.collection('habitCompletions').findOne({
      habitId,
      userId: user._id.toString(),
      date: today
    })

    const currentStreak = await calculateCurrentStreak(db, habitId, user._id.toString())
    const longestStreak = await calculateLongestStreak(db, habitId, user._id.toString())
    const totalCompletions = await db.collection('habitCompletions')
      .countDocuments({
        habitId,
        userId: user._id.toString(),
        completed: true
      })

    const habitWithStats = {
      ...updatedHabit,
      todayCompleted: todayCompletion?.completed || false,
      currentStreak,
      longestStreak,
      totalCompletions
    }

    return NextResponse.json(habitWithStats)
  } catch (error) {
    console.error('PUT /api/habits/[id] error:', error)
    return NextResponse.json(
      { error: 'Failed to update habit' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession()
    
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const habitId = params.id

    // Validate ObjectId
    if (!ObjectId.isValid(habitId)) {
      return NextResponse.json({ error: 'Invalid habit ID' }, { status: 400 })
    }

    const client = await clientPromise
    const db = client.db()
    
    // Get user by email
    const user = await db.collection('users').findOne({ email: session.user.email })
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Soft delete the habit (mark as inactive instead of deleting)
    const result = await db.collection('habits').updateOne(
      {
        _id: new ObjectId(habitId),
        userId: user._id.toString()
      },
      { 
        $set: { 
          isActive: false,
          updatedAt: new Date()
        }
      }
    )

    if (result.matchedCount === 0) {
      return NextResponse.json({ error: 'Habit not found' }, { status: 404 })
    }

    return NextResponse.json({ message: 'Habit deleted successfully' })
  } catch (error) {
    console.error('DELETE /api/habits/[id] error:', error)
    return NextResponse.json(
      { error: 'Failed to delete habit' },
      { status: 500 }
    )
  }
}

// Helper functions (same as in main habits route)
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
  for (let i = 0; i < 100; i++) {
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
        currentStreak++
      } else {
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

function getDefaultColor(category: string): string {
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