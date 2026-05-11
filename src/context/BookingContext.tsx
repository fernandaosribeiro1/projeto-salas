import React, { createContext, useContext, useState, useCallback, useEffect } from "react";
import { Booking } from "@/data/rooms";
import { supabase } from "@/integrations/supabase/client";

interface BookingContextType {
  bookings: Booking[];
  loading: boolean;
  addBooking: (booking: Omit<Booking, "id" | "createdAt">) => Promise<void>;
  updateBooking: (id: string, booking: Partial<Booking>) => Promise<void>;
  deleteBooking: (id: string) => Promise<void>;
  refreshBookings: () => Promise<void>;
}

const BookingContext = createContext<BookingContextType | undefined>(undefined);

function mapRow(row: any): Booking {
  return {
    id: row.id,
    roomId: row.room_id,
    responsible: row.responsible,
    participants: row.participants,
    guests: row.guests || [],
    date: row.date,
    startTime: row.start_time,
    endTime: row.end_time,
    meetingType: row.meeting_type as "internal" | "external",
    isHybrid: row.is_hybrid,
    vcLink: row.vc_link || undefined,
    vcId: row.vc_id || undefined,
    attachments: row.attachments || [],
    notes: row.notes || undefined,
    createdAt: row.created_at,
  };
}

export function BookingProvider({ children }: { children: React.ReactNode }) {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchBookings = useCallback(async () => {
    const { data, error } = await supabase
      .from("bookings")
      .select("*")
      .order("date", { ascending: true });
    if (!error && data) {
      setBookings(data.map(mapRow));
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchBookings();

    // Realtime subscription so all users see changes
    const channel = supabase
      .channel("bookings-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "bookings" }, () => {
        fetchBookings();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchBookings]);

  const addBooking = useCallback(async (booking: Omit<Booking, "id" | "createdAt">) => {
    const { error } = await supabase.from("bookings").insert({
      room_id: booking.roomId,
      responsible: booking.responsible,
      participants: booking.participants,
      guests: booking.guests,
      date: booking.date,
      start_time: booking.startTime,
      end_time: booking.endTime,
      meeting_type: booking.meetingType,
      is_hybrid: booking.isHybrid,
      vc_link: booking.vcLink || null,
      vc_id: booking.vcId || null,
      attachments: booking.attachments || [],
      notes: booking.notes || null,
    });
    if (error) throw error;
    await fetchBookings();
  }, [fetchBookings]);

  const updateBooking = useCallback(async (id: string, updates: Partial<Booking>) => {
    const { error } = await supabase.from("bookings").update({
      responsible: updates.responsible,
      participants: updates.participants,
      guests: updates.guests,
      date: updates.date,
      start_time: updates.startTime,
      end_time: updates.endTime,
      meeting_type: updates.meetingType,
      is_hybrid: updates.isHybrid,
      vc_link: updates.vcLink || null,
      vc_id: updates.vcId || null,
      attachments: updates.attachments,
      notes: updates.notes || null,
    }).eq("id", id);
    if (error) throw error;
    await fetchBookings();
  }, [fetchBookings]);

  const deleteBooking = useCallback(async (id: string) => {
    const { error } = await supabase.from("bookings").delete().eq("id", id);
    if (error) throw error;
    await fetchBookings();
  }, [fetchBookings]);

  return (
    <BookingContext.Provider value={{ bookings, loading, addBooking, updateBooking, deleteBooking, refreshBookings: fetchBookings }}>
      {children}
    </BookingContext.Provider>
  );
}

export function useBookings() {
  const ctx = useContext(BookingContext);
  if (!ctx) throw new Error("useBookings must be used within BookingProvider");
  return ctx;
}
