"use client";

import Cal, { getCalApi } from "@calcom/embed-react";
import { useEffect } from "react";
import { CAL_LINK } from "@/lib/constants";

export default function BookingWidget() {
  useEffect(() => {
    (async () => {
      const cal = await getCalApi();
      cal("ui", {
        theme: "dark",
        styles: { branding: { brandColor: "#9b6cf0" } },
        layout: "month_view",
      });
    })();
  }, []);

  return (
    <Cal
      calLink={CAL_LINK}
      style={{ width: "100%", height: "100%" }}
      config={{ layout: "month_view", theme: "dark" }}
    />
  );
}
