"use client";

import { useState } from "react";
import Map, { Marker, Popup, NavigationControl } from "react-map-gl/maplibre";

type EventMarker = {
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

type Props = {
  events: EventMarker[];
};

function getCategoryEmoji(category: string) {
  switch (category) {
    case "park": return "🌳";
    case "slide": return "🛝";
    case "playground": return "🎠";
    default: return "📍";
  }
}

export default function EventsMap({ events }: Props) {
  const [popupInfo, setPopupInfo] = useState<EventMarker | null>(null);

  const initialViewState = events.length > 0
    ? { longitude: events[0].longitude, latitude: events[0].latitude, zoom: 13 }
    : { longitude: -110.9613, latitude: 29.0892, zoom: 13 };

  return (
    <div style={{ height: "420px", width: "100%", borderRadius: "12px", overflow: "hidden" }}>
      <Map
        initialViewState={initialViewState}
        style={{ width: "100%", height: "100%" }}
        mapStyle="https://basemaps.cartocdn.com/gl/positron-gl-style/style.json"
      >
        <NavigationControl position="top-right" showCompass={false} />

        {events.map((event) => (
          <Marker
            key={event.id}
            longitude={event.longitude}
            latitude={event.latitude}
            anchor="bottom"
            onClick={(e) => {
              e.originalEvent.stopPropagation();
              setPopupInfo(event);
            }}
          >
            <div style={{ fontSize: "24px", cursor: "pointer", lineHeight: 1 }}>
              {getCategoryEmoji(event.category)}
            </div>
          </Marker>
        ))}

        {popupInfo && (
          <Popup
            longitude={popupInfo.longitude}
            latitude={popupInfo.latitude}
            anchor="top"
            onClose={() => setPopupInfo(null)}
            closeOnClick={false}
            maxWidth="220px"
          >
            <div className="space-y-1 p-1 min-w-[160px]">
              <p className="font-semibold text-sm">{popupInfo.place_name}</p>
              <p className="text-xs text-gray-500">{popupInfo.category} · ⭐ {popupInfo.rating}/5</p>
              <p className="text-xs text-gray-400">{popupInfo.visited_at}</p>
              {popupInfo.comment && (
                <p className="text-xs text-gray-600">{popupInfo.comment}</p>
              )}
              {popupInfo.image_urls.length > 0 && (
                <img
                  src={popupInfo.image_urls[0]}
                  alt={popupInfo.place_name}
                  className="w-full h-24 object-cover rounded-md mt-1"
                />
              )}
            </div>
          </Popup>
        )}
      </Map>
    </div>
  );
}
