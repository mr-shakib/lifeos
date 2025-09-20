import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import clientPromise from '@/lib/mongodb'
import { ObjectId } from 'mongodb'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession()
    
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')
    const type = searchParams.get('type')
    const status = searchParams.get('status')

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

    if (startDate && endDate) {
      query.date = {
        $gte: startDate,
        $lte: endDate
      }
    }

    if (type) {
      query.type = type
    }

    if (status) {
      query.status = status
    }

    // Get all plans for this user
    const plans = await db.collection('sharedPlans')
      .find(query)
      .sort({ date: 1, createdAt: -1 })
      .toArray()

    return NextResponse.json(plans)
  } catch (error) {
    console.error('GET /api/shared-plans error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch plans' },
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

    const { title, description, type, date, location, budget, priority, partnerName } = await request.json()
    
    // Validate required fields
    if (!title || !type || !date) {
      return NextResponse.json(
        { error: 'Title, type, and date are required' },
        { status: 400 }
      )
    }

    // Validate type
    if (!['date', 'trip', 'goal'].includes(type)) {
      return NextResponse.json(
        { error: 'Type must be date, trip, or goal' },
        { status: 400 }
      )
    }

    // Validate priority
    if (priority && !['low', 'medium', 'high'].includes(priority)) {
      return NextResponse.json(
        { error: 'Priority must be low, medium, or high' },
        { status: 400 }
      )
    }

    // Validate date format (YYYY-MM-DD)
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/
    if (!dateRegex.test(date)) {
      return NextResponse.json(
        { error: 'Invalid date format. Use YYYY-MM-DD' },
        { status: 400 }
      )
    }

    // Validate budget if provided
    if (budget && (isNaN(parseFloat(budget)) || parseFloat(budget) < 0)) {
      return NextResponse.json(
        { error: 'Budget must be a positive number' },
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

    // Create new plan
    const newPlan = {
      title: title.trim(),
      description: description?.trim() || '',
      type,
      date,
      location: location?.trim() || '',
      budget: budget ? parseFloat(budget) : null,
      priority: priority || 'medium',
      partnerName: partnerName?.trim() || '',
      status: 'planned', // planned, in-progress, completed, cancelled
      userId: user._id.toString(),
      createdAt: new Date(),
      updatedAt: new Date()
    }

    const result = await db.collection('sharedPlans').insertOne(newPlan)
    
    // Return the created plan with the new ID
    const createdPlan = {
      _id: result.insertedId,
      ...newPlan
    }

    return NextResponse.json(createdPlan, { status: 201 })
  } catch (error) {
    console.error('POST /api/shared-plans error:', error)
    return NextResponse.json(
      { error: 'Failed to create plan' },
      { status: 500 }
    )
  }
}