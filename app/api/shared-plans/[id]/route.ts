import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import clientPromise from '@/lib/mongodb'
import { ObjectId } from 'mongodb'

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession()
    
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const planId = params.id

    // Validate ObjectId
    if (!ObjectId.isValid(planId)) {
      return NextResponse.json({ error: 'Invalid plan ID' }, { status: 400 })
    }

    const client = await clientPromise
    const db = client.db()
    
    // Get user by email
    const user = await db.collection('users').findOne({ email: session.user.email })
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Get the plan (only if it belongs to the current user)
    const plan = await db.collection('sharedPlans').findOne({
      _id: new ObjectId(planId),
      userId: user._id.toString()
    })

    if (!plan) {
      return NextResponse.json({ error: 'Plan not found' }, { status: 404 })
    }

    return NextResponse.json(plan)
  } catch (error) {
    console.error('GET /api/shared-plans/[id] error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch plan' },
      { status: 500 }
    )
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession()
    
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { title, description, type, date, location, budget, priority, partnerName, status } = await request.json()
    const planId = params.id

    // Validate ObjectId
    if (!ObjectId.isValid(planId)) {
      return NextResponse.json({ error: 'Invalid plan ID' }, { status: 400 })
    }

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

    // Validate status
    if (status && !['planned', 'in-progress', 'completed', 'cancelled'].includes(status)) {
      return NextResponse.json(
        { error: 'Status must be planned, in-progress, completed, or cancelled' },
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

    // Update the plan (only if it belongs to the current user)
    const updateData = {
      title: title.trim(),
      description: description?.trim() || '',
      type,
      date,
      location: location?.trim() || '',
      budget: budget ? parseFloat(budget) : null,
      priority: priority || 'medium',
      partnerName: partnerName?.trim() || '',
      status: status || 'planned',
      updatedAt: new Date()
    }

    const result = await db.collection('sharedPlans').updateOne(
      { 
        _id: new ObjectId(planId),
        userId: user._id.toString()
      },
      { $set: updateData }
    )

    if (result.matchedCount === 0) {
      return NextResponse.json({ error: 'Plan not found' }, { status: 404 })
    }

    // Get the updated plan
    const updatedPlan = await db.collection('sharedPlans').findOne({
      _id: new ObjectId(planId)
    })

    return NextResponse.json(updatedPlan)
  } catch (error) {
    console.error('PUT /api/shared-plans/[id] error:', error)
    return NextResponse.json(
      { error: 'Failed to update plan' },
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

    const planId = params.id

    // Validate ObjectId
    if (!ObjectId.isValid(planId)) {
      return NextResponse.json({ error: 'Invalid plan ID' }, { status: 400 })
    }

    const client = await clientPromise
    const db = client.db()
    
    // Get user by email
    const user = await db.collection('users').findOne({ email: session.user.email })
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Delete the plan (only if it belongs to the current user)
    const result = await db.collection('sharedPlans').deleteOne({
      _id: new ObjectId(planId),
      userId: user._id.toString()
    })

    if (result.deletedCount === 0) {
      return NextResponse.json({ error: 'Plan not found' }, { status: 404 })
    }

    return NextResponse.json({ message: 'Plan deleted successfully' })
  } catch (error) {
    console.error('DELETE /api/shared-plans/[id] error:', error)
    return NextResponse.json(
      { error: 'Failed to delete plan' },
      { status: 500 }
    )
  }
}