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

    // Get all tasks for this user
    const tasks = await db.collection('tasks')
      .find({ userId: user._id.toString() })
      .sort({ createdAt: -1 })
      .toArray()

    return NextResponse.json(tasks)
  } catch (error) {
    console.error('GET /api/tasks error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch tasks' },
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

    const { title, description, category, priority, dueDate } = await request.json()
    
    // Validate required fields
    if (!title || !category) {
      return NextResponse.json(
        { error: 'Title and category are required' },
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

    // Create new task
    const newTask = {
      title,
      description: description || '',
      category,
      priority: priority || 'medium',
      status: 'todo',
      dueDate: dueDate ? new Date(dueDate) : null,
      userId: user._id.toString(),
      createdAt: new Date(),
      updatedAt: new Date()
    }

    const result = await db.collection('tasks').insertOne(newTask)
    
    // Return the created task with the new ID
    const createdTask = {
      _id: result.insertedId,
      ...newTask
    }

    return NextResponse.json(createdTask, { status: 201 })
  } catch (error) {
    console.error('POST /api/tasks error:', error)
    return NextResponse.json(
      { error: 'Failed to create task' },
      { status: 500 }
    )
  }
}