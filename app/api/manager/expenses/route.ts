import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { verifyToken } from '@/lib/auth/jwt'

export async function GET(request: NextRequest) {
  try {
    const token =
      request.cookies.get('token')?.value ||
      request.headers.get('Authorization')?.replace('Bearer ', '')

    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const payload = verifyToken(token)
    if (!payload || (payload.role !== 'hotel_manager' && payload.role !== 'admin')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const searchParams = request.nextUrl.searchParams
    const startDateParam = searchParams.get('startDate')
    const endDateParam = searchParams.get('endDate')
    const categoryParam = searchParams.get('category')
    const requestedHotelId = searchParams.get('hotelId')

    let hotelId = payload.hotelId
    if (payload.role === 'admin' && requestedHotelId) {
      hotelId = Number(requestedHotelId)
    } else if (!hotelId) {
      const user = await prisma.user.findUnique({
        where: { id: payload.userId },
        select: { hotelId: true },
      })
      hotelId = user?.hotelId ?? undefined
    }

    if (!hotelId) {
      // If admin with no specific hotel requested, fetch first available hotel or empty
      const firstHotel = await prisma.hotel.findFirst()
      if (firstHotel) hotelId = firstHotel.id
    }

    if (!hotelId) {
      return NextResponse.json({
        success: true,
        expenses: [],
        hotel: null,
        stats: { totalExpenses: 0, count: 0, byCategory: {} },
      })
    }

    const whereClause: any = { hotelId }

    if (startDateParam || endDateParam) {
      whereClause.date = {}
      if (startDateParam) {
        whereClause.date.gte = new Date(`${startDateParam}T00:00:00.000Z`)
      }
      if (endDateParam) {
        whereClause.date.lte = new Date(`${endDateParam}T23:59:59.999Z`)
      }
    }

    if (categoryParam && categoryParam !== 'all') {
      whereClause.category = categoryParam
    }

    const [expenses, hotel] = await Promise.all([
      prisma.expense.findMany({
        where: whereClause,
        orderBy: { date: 'desc' },
      }),
      prisma.hotel.findUnique({
        where: { id: hotelId },
        select: { id: true, name: true, city: true, address: true, country: true, phone: true, email: true },
      }),
    ])

    const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0)
    const byCategory: Record<string, number> = {}
    for (const e of expenses) {
      byCategory[e.category] = (byCategory[e.category] || 0) + e.amount
    }

    return NextResponse.json({
      success: true,
      hotel,
      expenses,
      stats: {
        totalExpenses,
        count: expenses.length,
        byCategory,
      },
    })
  } catch (error: any) {
    console.error('Error fetching manager expenses:', error)
    return NextResponse.json({ error: error?.message || 'Failed to load expenses' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const token =
      request.cookies.get('token')?.value ||
      request.headers.get('Authorization')?.replace('Bearer ', '')

    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const payload = verifyToken(token)
    if (!payload || (payload.role !== 'hotel_manager' && payload.role !== 'admin')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    let hotelId = payload.hotelId
    if (!hotelId) {
      const user = await prisma.user.findUnique({
        where: { id: payload.userId },
        select: { hotelId: true },
      })
      hotelId = user?.hotelId ?? undefined
    }

    if (!hotelId) {
      return NextResponse.json({ error: 'No hotel property assigned to manager' }, { status: 400 })
    }

    const body = await request.json()
    const { title, category, amount, paymentMethod = 'cash', notes, date } = body

    if (!title || !category || !amount) {
      return NextResponse.json({ error: 'Expense title, category, and amount are required' }, { status: 400 })
    }

    const expense = await prisma.expense.create({
      data: {
        hotelId,
        title: title.trim(),
        category: category.trim(),
        amount: Number(amount),
        paymentMethod: paymentMethod.trim(),
        notes: notes ? notes.trim() : null,
        date: date ? new Date(date) : new Date(),
        createdBy: `${payload.firstName || ''} ${payload.lastName || ''}`.trim() || 'Manager',
      },
    })

    return NextResponse.json({
      success: true,
      message: `Expense "${expense.title}" (PKR ${expense.amount.toLocaleString()}) recorded successfully!`,
      expense,
    })
  } catch (error: any) {
    console.error('Error creating expense:', error)
    return NextResponse.json({ error: error?.message || 'Failed to record expense' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const token =
      request.cookies.get('token')?.value ||
      request.headers.get('Authorization')?.replace('Bearer ', '')

    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    const payload = verifyToken(token)
    if (!payload || (payload.role !== 'hotel_manager' && payload.role !== 'admin')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const url = new URL(request.url)
    const expenseId = Number(url.searchParams.get('id'))
    if (!expenseId || Number.isNaN(expenseId)) {
      return NextResponse.json({ error: 'Invalid expense ID' }, { status: 400 })
    }

    await prisma.expense.delete({
      where: { id: expenseId },
    })

    return NextResponse.json({
      success: true,
      message: 'Expense record deleted successfully.',
    })
  } catch (error: any) {
    console.error('Error deleting expense:', error)
    return NextResponse.json({ error: error?.message || 'Failed to delete expense' }, { status: 500 })
  }
}
