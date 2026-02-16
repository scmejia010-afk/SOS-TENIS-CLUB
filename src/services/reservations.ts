
import { supabase } from '@/lib/supabase';
import type { Reservation, ClassSlot, User } from '@/types';

// Fetch all fixed class slots
export async function getClassSlots(): Promise<ClassSlot[]> {
    const { data, error } = await supabase
        .from('class_slots')
        .select('*');

    if (error) {
        console.error('Error fetching class slots:', error);
        return [];
    }

    // Map snake_case database columns to camelCase frontend types
    return data.map((slot: any) => ({
        id: slot.id,
        dayOfWeek: slot.day_of_week,
        dayName: slot.day_name,
        startTime: slot.start_time,
        endTime: slot.end_time,
        categories: slot.categories,
        venue: slot.venue,
        capacity: slot.capacity
    }));
}

// Get user's reservations
export async function getUserReservations(userId: string): Promise<(Reservation & { classSlot?: ClassSlot })[]> {
    const { data, error } = await supabase
        .from('reservations')
        .select(`
      *,
      class_slot:class_slots(*)
    `)
        .eq('user_id', userId)
        .order('date', { ascending: true });

    if (error) {
        console.error('Error fetching user reservations:', error);
        return [];
    }

    return data.map((r: any) => ({
        id: r.id,
        userId: r.user_id,
        classSlotId: r.class_slot_id,
        date: r.date,
        createdAt: r.created_at,
        classSlot: r.class_slot ? {
            id: r.class_slot.id,
            dayOfWeek: r.class_slot.day_of_week,
            dayName: r.class_slot.day_name,
            startTime: r.class_slot.start_time,
            endTime: r.class_slot.end_time,
            categories: r.class_slot.categories,
            venue: r.class_slot.venue,
            capacity: r.class_slot.capacity
        } : undefined,
    }));
}

// Get all reservations (for Admin)
export async function getAllReservations(): Promise<(Reservation & { classSlot?: ClassSlot; userName?: string; userCategory?: string })[]> {
    const { data, error } = await supabase
        .from('reservations')
        .select(`
      *,
      class_slot:class_slots(*),
      profile:profiles(name, category)
    `)
        .order('date', { ascending: false });

    if (error) {
        console.error('Error fetching all reservations:', error);
        return [];
    }

    return data.map((r: any) => ({
        id: r.id,
        userId: r.user_id,
        classSlotId: r.class_slot_id,
        date: r.date,
        createdAt: r.created_at,
        classSlot: r.class_slot ? {
            id: r.class_slot.id,
            dayOfWeek: r.class_slot.day_of_week,
            dayName: r.class_slot.day_name,
            startTime: r.class_slot.start_time,
            endTime: r.class_slot.end_time,
            categories: r.class_slot.categories,
            venue: r.class_slot.venue,
            capacity: r.class_slot.capacity
        } : undefined,
        userName: r.profile?.name,
        userCategory: r.profile?.category,
    }));
}

// Create a reservation using Credit System (New)
export async function createReservation(
    userId: string,
    classSlotId: string,
    date: string,
    userPlan: string // Kept for compatibility but logic is now Credit-based
): Promise<{ success: boolean; error?: string }> {

    // Call RPC that checks credits and deduplicates
    const { data, error } = await supabase.rpc('create_reservation_credit', {
        p_user_id: userId,
        p_slot_id: classSlotId,
        p_date: date
    });

    if (error) {
        console.error('Error creating reservation:', error);
        return { success: false, error: error.message };
    }

    if (!data.success) {
        return { success: false, error: data.message };
    }

    return { success: true };
}

// Cancel reservation with Strict Policy (1h 15m rule)
export async function cancelReservation(reservationId: string): Promise<{ success: boolean; error?: string }> {
    const { data, error } = await supabase.rpc('cancel_reservation_strict', {
        reservation_id: reservationId
    });

    if (error) {
        return { success: false, error: error.message };
    }

    if (!data.success) {
        return { success: false, error: data.message };
    }

    return { success: true };
}

// Admin: Assign Package & Auto-book
export async function assignClassPackage(
    userId: string,
    credits: number,
    autoSlotIds?: string[]
): Promise<{ success: boolean; booked: number; creditsRemaining: number; error?: string }> {
    const { data, error } = await supabase.rpc('assign_class_package', {
        target_user_id: userId,
        package_credits: credits,
        auto_slot_ids: autoSlotIds || null
    });

    if (error) {
        console.error('Error assigning package:', error);
        return { success: false, booked: 0, creditsRemaining: 0, error: error.message };
    }

    return {
        success: data.success,
        booked: data.booked,
        creditsRemaining: data.credits_remaining
    };
}

// Helpers for dates (reused from store/utils)
export function toLocalDateStr(d: Date): string {
    const y = d.getFullYear();
    const m = d.getMonth() + 1;
    const day = d.getDate();
    return `${y}-${String(m).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function getUpcomingWeekDates(): { date: string; dayOfWeek: number; dayName: string }[] {
    const today = new Date();
    const currentDay = today.getDay();
    const monday = new Date(today);
    const diff = currentDay === 0 ? -6 : 1 - currentDay;
    monday.setDate(today.getDate() + diff);

    const dates: { date: string; dayOfWeek: number; dayName: string }[] = [];
    const dayNames = ['', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'];

    for (let week = 0; week < 2; week++) {
        for (let i = 0; i < 5; i++) {
            const d = new Date(monday);
            d.setDate(monday.getDate() + (week * 7) + i);
            dates.push({
                date: toLocalDateStr(d),
                dayOfWeek: i + 1,
                dayName: dayNames[i + 1],
            });
        }
    }
    return dates;
}
