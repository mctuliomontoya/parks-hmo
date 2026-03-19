"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import EventsMap from "@/components/EventsMap";
import AddEventModal from "@/components/AddEventModal";
import { Button } from "@/components/ui/button";

type EventRow = {
  id: string;
  rating: number;
  comment: string | null;
  visited_at: string;
  place_id: string;
  places: {
    id: string;
    name: string;
    category: string;
    latitude: number;
    longitude: number;
  } | null;
  event_images: { public_url: string }[];
};

type MarkerEvent = {
  id: string;
  place_name: string;
  category: string;
  latitude: number;
  longitude: number;
  rating: number;
  comment: string | null;
  visited_at: string;
  image_urls: string[];
};

function getCategoryLabel(category: string) {
  switch (category) {
    case "park": return "🌳 Parque";
    case "slide": return "🛝 Resbaladero";
    case "playground": return "🎠 Juegos";
    default: return "📍 Otro";
  }
}

export default function HomePage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [userId, setUserId] = useState<string | null>(null);
  const [events, setEvents] = useState<MarkerEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        setUserId(session.user.id);
        await fetchEvents();
      }
      setLoading(false);
    };

    loadSession();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        if (session?.user) {
          setUserId(session.user.id);
          await fetchEvents();
        } else {
          setUserId(null);
          setEvents([]);
        }
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  async function fetchEvents() {
    const { data, error } = await supabase
      .from("events")
      .select(
        `id, rating, comment, visited_at, place_id,
         places(id, name, category, latitude, longitude),
         event_images(public_url)`
      )
      .order("visited_at", { ascending: false });

    if (error) {
      console.error(error);
      return;
    }

    const mapped: MarkerEvent[] = (data as unknown as EventRow[])
      .filter((row) => row.places)
      .map((row) => ({
        id: row.id,
        place_name: row.places!.name,
        category: row.places!.category,
        latitude: row.places!.latitude,
        longitude: row.places!.longitude,
        rating: row.rating,
        comment: row.comment,
        visited_at: row.visited_at,
        image_urls: (row.event_images ?? [])
          .map((img) => img.public_url)
          .filter(Boolean),
      }));

    setEvents(mapped);
  }

  async function signIn() {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) { alert(error.message); return; }
    setUserId(data.user.id);
    await fetchEvents();
  }

  async function signOut() {
    await supabase.auth.signOut();
    setUserId(null);
    setEvents([]);
  }

  async function deleteEvent(id: string) {
    await supabase.from("events").delete().eq("id", id);
    await fetchEvents();
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <div className="text-muted-foreground text-sm">Cargando...</div>
      </main>
    );
  }

  if (!userId) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background p-4">
        <div className="w-full max-w-xs space-y-4">
          <h1 className="text-xl font-semibold tracking-tight">Bitácora de parques</h1>
          <div className="space-y-2">
            <input
              className="w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
              type="email"
              placeholder="Correo"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <input
              className="w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
              type="password"
              placeholder="Contraseña"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <Button className="w-full" onClick={signIn}>
              Iniciar sesión
            </Button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-background">
      {/* Header */}
      <div className="flex items-center justify-between border-b px-4 py-3">
        <h1 className="font-semibold tracking-tight">Parques HMO</h1>
        <div className="flex items-center gap-2">
          <AddEventModal userId={userId} onCreated={fetchEvents} />
          <Button variant="outline" size="sm" onClick={signOut}>
            Salir
          </Button>
        </div>
      </div>

      {/* Map */}
      <div className="p-4">
        <EventsMap events={events} />
      </div>

      {/* Event list */}
      <div className="px-4 pb-8 space-y-2">
        <p className="text-xs text-muted-foreground uppercase tracking-wider font-medium">
          {events.length} {events.length === 1 ? "registro" : "registros"}
        </p>
        {events.length === 0 ? (
          <p className="text-sm text-muted-foreground py-6 text-center">
            Todavía no hay registros.
          </p>
        ) : (
          events.map((event) => (
            <div
              key={event.id}
              className="rounded-xl border bg-card p-3 flex gap-3"
            >
              {event.image_urls.length > 0 && (
                <img
                  src={event.image_urls[0]}
                  alt={event.place_name}
                  className="h-16 w-16 shrink-0 rounded-lg object-cover"
                />
              )}
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm truncate">{event.place_name}</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {getCategoryLabel(event.category)} · {"⭐".repeat(event.rating)} · {event.visited_at}
                </p>
                {event.comment && (
                  <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{event.comment}</p>
                )}
              </div>
              <button
                onClick={() => deleteEvent(event.id)}
                className="text-muted-foreground hover:text-destructive transition-colors shrink-0 text-xs"
              >
                ✕
              </button>
            </div>
          ))
        )}
      </div>
    </main>
  );
}
