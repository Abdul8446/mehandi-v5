import { NextResponse } from 'next/server';
import dbConnect from '@/lib/mongoose';
import { BookingSettings } from '@/models/BookingSettings';
import Booking from '@/models/Booking';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await dbConnect();
    
    // Clean up duplicate settings if any exist
    const count = await BookingSettings.countDocuments();
    if (count > 1) {
      const first = await BookingSettings.findOne().sort({ createdAt: 1 });
      if (first) {
        await BookingSettings.deleteMany({ _id: { $ne: first._id } });
      }
    }

    let settings = await BookingSettings.findOneAndUpdate(
      {},
      { $setOnInsert: { labelText: 'Available Dates (Next 30 Days)', durationDays: 30 } },
      { new: true, upsert: true }
    );
    
    // Fetch confirmed bookings
    const confirmedBookings = await Booking.find({ status: 'confirmed' }).select('date');
    const confirmedDates = confirmedBookings.map(b => {
      return new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Kolkata',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      }).format(new Date(b.date));
    });
    const uniqueConfirmedDates = Array.from(new Set(confirmedDates));
    
    return NextResponse.json({
      settings,
      confirmedDates: uniqueConfirmedDates
    });
  } catch (error) {
    console.error('Error fetching booking settings:', error);
    return NextResponse.json({ error: 'Failed to load booking settings' }, { status: 500 });
  }
}

