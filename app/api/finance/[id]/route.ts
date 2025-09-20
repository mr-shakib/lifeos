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

    const { type, category, amount, description, date } = await request.json()
    const transactionId = params.id

    // Validate ObjectId
    if (!ObjectId.isValid(transactionId)) {
      return NextResponse.json({ error: 'Invalid transaction ID' }, { status: 400 })
    }

    // Validate required fields
    if (!type || !category || !amount || !date) {
      return NextResponse.json(
        { error: 'Type, category, amount, and date are required' },
        { status: 400 }
      )
    }

    // Validate type
    if (!['income', 'expense'].includes(type)) {
      return NextResponse.json(
        { error: 'Type must be either income or expense' },
        { status: 400 }
      )
    }

    // Validate amount is positive number
    const numAmount = parseFloat(amount)
    if (isNaN(numAmount) || numAmount <= 0) {
      return NextResponse.json(
        { error: 'Amount must be a positive number' },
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

    // Validate categories
    const validIncomeCategories = [
      'Salary', 'Freelance', 'Business', 'Investments', 'Gifts', 'Other Income'
    ]
    const validExpenseCategories = [
      'Food & Dining', 'Transportation', 'Shopping', 'Entertainment', 
      'Bills & Utilities', 'Healthcare', 'Education', 'Travel', 
      'Personal Care', 'Gifts & Donations', 'Other Expenses'
    ]

    const validCategories = type === 'income' ? validIncomeCategories : validExpenseCategories
    if (!validCategories.includes(category)) {
      return NextResponse.json(
        { error: `Invalid category for ${type}` },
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

    // Update the transaction (only if it belongs to the current user)
    const updateData = {
      type,
      category,
      amount: numAmount,
      description: description?.trim() || '',
      date,
      updatedAt: new Date()
    }

    const result = await db.collection('transactions').updateOne(
      { 
        _id: new ObjectId(transactionId),
        userId: user._id.toString()
      },
      { $set: updateData }
    )

    if (result.matchedCount === 0) {
      return NextResponse.json({ error: 'Transaction not found' }, { status: 404 })
    }

    // Get the updated transaction
    const updatedTransaction = await db.collection('transactions').findOne({
      _id: new ObjectId(transactionId)
    })

    return NextResponse.json(updatedTransaction)
  } catch (error) {
    console.error('PUT /api/finance/[id] error:', error)
    return NextResponse.json(
      { error: 'Failed to update transaction' },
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

    const transactionId = params.id

    // Validate ObjectId
    if (!ObjectId.isValid(transactionId)) {
      return NextResponse.json({ error: 'Invalid transaction ID' }, { status: 400 })
    }

    const client = await clientPromise
    const db = client.db()
    
    // Get user by email
    const user = await db.collection('users').findOne({ email: session.user.email })
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Delete the transaction (only if it belongs to the current user)
    const result = await db.collection('transactions').deleteOne({
      _id: new ObjectId(transactionId),
      userId: user._id.toString()
    })

    if (result.deletedCount === 0) {
      return NextResponse.json({ error: 'Transaction not found' }, { status: 404 })
    }

    return NextResponse.json({ message: 'Transaction deleted successfully' })
  } catch (error) {
    console.error('DELETE /api/finance/[id] error:', error)
    return NextResponse.json(
      { error: 'Failed to delete transaction' },
      { status: 500 }
    )
  }
}

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession()
    
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const transactionId = params.id

    // Validate ObjectId
    if (!ObjectId.isValid(transactionId)) {
      return NextResponse.json({ error: 'Invalid transaction ID' }, { status: 400 })
    }

    const client = await clientPromise
    const db = client.db()
    
    // Get user by email
    const user = await db.collection('users').findOne({ email: session.user.email })
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Get the transaction (only if it belongs to the current user)
    const transaction = await db.collection('transactions').findOne({
      _id: new ObjectId(transactionId),
      userId: user._id.toString()
    })

    if (!transaction) {
      return NextResponse.json({ error: 'Transaction not found' }, { status: 404 })
    }

    return NextResponse.json(transaction)
  } catch (error) {
    console.error('GET /api/finance/[id] error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch transaction' },
      { status: 500 }
    )
  }
}