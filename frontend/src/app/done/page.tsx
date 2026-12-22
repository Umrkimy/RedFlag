"use client";


import { Card } from "@/components/card";
import { GuardedPage } from "@/components/guarded-page";
import { PixelLogo } from "@/components/pixel-logo";
import { ProgressRedirect } from "@/components/progress-redirect";

export default function DonePage() {
  return (
    <GuardedPage>
      {(_user, status) => {
        if (!status.post_test) return <ProgressRedirect to="/post-test" />;
        if (!status.sus) return <ProgressRedirect to="/sus" />;
        return (
          <Card className="mx-auto max-w-lg text-center">
            <PixelLogo className="mx-auto mb-5 size-[5.625rem] [image-rendering:pixelated]" />
            <h1 className="text-2xl font-semibold">Thank you for taking part</h1>
            <p className="mt-3 text-muted">Your case report and study responses have been submitted.</p>
          </Card>
        );
      }}
    </GuardedPage>
  );
}
