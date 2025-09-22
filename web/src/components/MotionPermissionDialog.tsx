"use client";

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

export default function MotionPermissionDialog({
  open,
  onGrant,
}: {
  open: boolean;
  onGrant: () => Promise<void> | void;
}) {
  return (
    <Dialog open={open}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Allow Motion Access</DialogTitle>
          <DialogDescription>
            To count steps accurately, we need access to your phone’s motion sensors. You can change this later in
            Settings.
          </DialogDescription>
        </DialogHeader>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={() => location.reload()}>Not now</Button>
          <Button onClick={async () => { await onGrant(); }}>
            Allow
            </Button>

        </div>
      </DialogContent>
    </Dialog>
  );
}
