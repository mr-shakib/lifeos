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
    const type = searchParams.get('type') // 'income' or 'expense'
    const category = searchParams.get('category')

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

    if (category) {
      query.category = category
    }

    // Get all transactions for this user
    const transactions = await db.collection('transactions')
      .find(query)
      .sort({ date: -1, createdAt: -1 })
      .toArray()

    return NextResponse.json(transactions)
  } catch (error) {
    console.error('GET /api/finance error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch transactions' },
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

    const { type, category, amount, description, date } = await request.json()
    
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

    // Create new transaction
    const newTransaction = {
      type,
      category,
      amount: numAmount,
      description: description?.trim() || '',
      date,
      userId: user._id.toString(),
      createdAt: new Date(),
      updatedAt: new Date()
    }

    const result = await db.collection('transactions').insertOne(newTransaction)
    
    // Return the created transaction with the new ID
    const createdTransaction = {
      _id: result.insertedId,
      ...newTransaction
    }

    return NextResponse.json(createdTransaction, { status: 201 })
  } catch (error) {
    console.error('POST /api/finance error:', error)
    return NextResponse.json(
      { error: 'Failed to create transaction' },
      { status: 500 }
    )
  }
}