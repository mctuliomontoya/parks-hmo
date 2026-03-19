"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { MapPin, Star, Camera, X, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

type Props = {
  userId: string;
  onCreated: () => void;
};

export default function AddEventModal({ userId, onCreated }: Props) {
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [placeName, setPlaceName] = useState("");
  const [category, setCategory] = useState("park");
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [gettingLocation, setGettingLocation] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [visitedAt, setVisitedAt] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [photos, setPhotos] = useState<File[]>([]);
  const [photoPreviews, setPhotoPreviews] = useState<string[]>([]);

  function handlePhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    setPhotos((prev) => [...prev, ...files]);
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onloadend = () =>
        setPhotoPreviews((prev) => [...prev, reader.result as string]);
      reader.readAsDataURL(file);
    });
  }

  function removePhoto(index: number) {
    setPhotos((prev) => prev.filter((_, i) => i !== index));
    setPhotoPreviews((prev) => prev.filter((_, i) => i !== index));
  }

  function getLocation() {
    if (!navigator.geolocation) return;
    setGettingLocation(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(pos.coords.latitude);
        setLongitude(pos.coords.longitude);
        setGettingLocation(false);
      },
      () => setGettingLocation(false),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  function resetForm() {
    setPlaceName("");
    setCategory("park");
    setLatitude(null);
    setLongitude(null);
    setRating(5);
    setComment("");
    setVisitedAt(new Date().toISOString().split("T")[0]);
    setPhotos([]);
    setPhotoPreviews([]);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (latitude === null || longitude === null) {
      alert("Necesitás agregar una ubicación");
      return;
    }
    setSubmitting(true);

    try {
      const { data: place, error: placeError } = await supabase
        .from("places")
        .insert({ created_by: userId, name: placeName, category, latitude, longitude })
        .select()
        .single();
      if (placeError) throw placeError;

      const { data: event, error: eventError } = await supabase
        .from("events")
        .insert({ created_by: userId, place_id: place.id, rating, comment, visited_at: visitedAt })
        .select()
        .single();
      if (eventError) throw eventError;

      for (const file of photos) {
        const ext = file.name.split(".").pop();
        const path = `${userId}/${event.id}/${Date.now()}.${ext}`;
        const { error: uploadError } = await supabase.storage
          .from("event-images")
          .upload(path, file);
        if (uploadError) continue;

        const { data: { publicUrl } } = supabase.storage
          .from("event-images")
          .getPublicUrl(path);

        await supabase.from("event_images").insert({
          created_by: userId,
          event_id: event.id,
          bucket_name: "event-images",
          storage_path: path,
          public_url: publicUrl,
        });
      }

      resetForm();
      setOpen(false);
      onCreated();
    } catch (err) {
      console.error(err);
      alert("Error al guardar el evento");
    } finally {
      setSubmitting(false);
    }
  }

  const categories = [
    { value: "park", label: "🌳 Parque" },
    { value: "slide", label: "🛝 Resbaladero" },
    { value: "playground", label: "🎠 Juegos" },
    { value: "other", label: "📍 Otro" },
  ];

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        setOpen(v);
        if (!v) resetForm();
      }}
    >
      <DialogTrigger asChild>
        <Button>+ Nuevo registro</Button>
      </DialogTrigger>
      <DialogContent className="max-w-sm mx-auto max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Nuevo registro</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          {/* Place name */}
          <input
            className="w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
            placeholder="Nombre del lugar"
            value={placeName}
            onChange={(e) => setPlaceName(e.target.value)}
            required
          />

          {/* Category */}
          <div className="grid grid-cols-2 gap-2">
            {categories.map((cat) => (
              <button
                key={cat.value}
                type="button"
                onClick={() => setCategory(cat.value)}
                className={cn(
                  "rounded-lg border px-3 py-2 text-sm text-left transition-colors",
                  category === cat.value
                    ? "border-foreground bg-foreground text-background"
                    : "border-border hover:bg-muted"
                )}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* Location */}
          <button
            type="button"
            onClick={getLocation}
            disabled={gettingLocation}
            className="flex w-full items-center gap-2 rounded-lg border px-3 py-2 text-sm hover:bg-muted disabled:opacity-50 transition-colors"
          >
            {gettingLocation ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <MapPin className="size-4" />
            )}
            {latitude !== null && longitude !== null
              ? `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`
              : gettingLocation
              ? "Obteniendo ubicación..."
              : "Usar mi ubicación"}
          </button>

          {/* Date */}
          <input
            className="w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
            type="date"
            value={visitedAt}
            onChange={(e) => setVisitedAt(e.target.value)}
            required
          />

          {/* Rating */}
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground">Puntuación</p>
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setRating(n)}
                  className="transition-transform hover:scale-110"
                >
                  <Star
                    className={cn(
                      "size-6",
                      n <= rating
                        ? "fill-foreground text-foreground"
                        : "text-border"
                    )}
                  />
                </button>
              ))}
            </div>
          </div>

          {/* Comment */}
          <textarea
            className="w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring resize-none"
            placeholder="Comentario (opcional)"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            rows={3}
          />

          {/* Photos */}
          <div className="space-y-2">
            <label
              htmlFor="photos"
              className="flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm hover:bg-muted transition-colors"
            >
              <Camera className="size-4" />
              Agregar fotos
              <input
                id="photos"
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={handlePhotoChange}
              />
            </label>
            {photoPreviews.length > 0 && (
              <div className="grid grid-cols-3 gap-1.5">
                {photoPreviews.map((src, i) => (
                  <div key={i} className="relative aspect-square">
                    <img
                      src={src}
                      alt=""
                      className="h-full w-full rounded-md object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => removePhoto(i)}
                      className="absolute -right-1 -top-1 flex size-5 items-center justify-center rounded-full bg-foreground text-background"
                    >
                      <X className="size-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <Button type="submit" className="w-full" disabled={submitting}>
            {submitting ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Guardando...
              </>
            ) : (
              "Guardar"
            )}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
