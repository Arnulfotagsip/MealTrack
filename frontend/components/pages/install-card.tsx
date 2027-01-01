"use client";
import { Check, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/surface";
import { useInstall } from "@/lib/install";

export function InstallCard() {
  const { status, install } = useInstall();
  if (status === "unknown") return null;
  return (
    <Card>
      <CardTitle>Install app</CardTitle>
      {status === "installed" ? (
        <p className="flex items-center gap-2 text-sm"><Check aria-hidden className="size-4 text-primary" />MealTrack is installed on this device</p>
      ) : (
        <div className="space-y-4 text-sm text-muted">
          <p>Open MealTrack from your home screen or desktop, in its own window.</p>
          {status === "ready" && <Button onClick={() => void install()}><Download aria-hidden className="size-4" />Install MealTrack</Button>}
          {status === "ios" && (
            <ol className="list-decimal space-y-1 pl-5 text-foreground">
              <li>Tap the Share button in your browser.</li>
              <li>Choose Add to Home Screen.</li>
              <li>Tap Add.</li>
            </ol>
          )}
          {status === "manual" && <p className="text-foreground">Open your browser&apos;s menu and choose Install app or Add to Home Screen. If you don&apos;t see it, MealTrack may already be installed, or you may need Chrome or Edge.</p>}
        </div>
      )}
    </Card>
  );
}
