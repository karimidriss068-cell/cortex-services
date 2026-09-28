// Internal route for the on-site booking page (src/app/book/page.tsx).
export const BOOKING_URL = "/book";

// GoHighLevel calendar widget ID, from the GHL embed code.
// If your GHL account uses a white-labeled domain instead of
// leadconnectorhq.com, update the iframe src in BookingWidget.tsx to match.
export const GHL_CALENDAR_ID = "CoDBfzNawn7CeNfXaOts";

// Which pre-rendered hero loop to play (see public/videos/ and
// "npm run build:hero-loops" to regenerate both from the source clip).
// Switch this one value to swap the whole site.
export const HERO_VIDEO_LOOP: "crossfade" | "boomerang" = "crossfade";
