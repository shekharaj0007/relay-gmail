import { Suspense } from "react";
import { CampaignDetail } from "@/components/campaign-detail";

export default function CampaignDetailPage() {
  return (
    <Suspense fallback={<p>Loading campaign...</p>}>
      <CampaignDetail />
    </Suspense>
  );
}
