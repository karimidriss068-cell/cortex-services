import Script from "next/script";
import { GHL_CALENDAR_ID } from "@/lib/constants";

export default function BookingWidget() {
  return (
    <>
      <iframe
        src={`https://api.leadconnectorhq.com/widget/booking/${GHL_CALENDAR_ID}`}
        style={{ width: "100%", border: "none", overflow: "hidden" }}
        scrolling="no"
        id={`${GHL_CALENDAR_ID}_booking`}
        title="Book a call with Kortex Recover"
        className="h-[1500px] sm:h-[1150px] lg:h-[980px]"
      />
      <Script src="https://link.msgsndr.com/js/form_embed.js" strategy="afterInteractive" />
    </>
  );
}
