import { CircleCheck, ScanLine } from "lucide-react";
import { Dialog } from "radix-ui";
import { Button } from "@/components/ui/button";
import { dateLabel } from "@/lib/format";

export function CheckInSuccessDialog({ participant, onClose, onNextScan, restoreFocus }) {
  const details = [
    ["No. WhatsApp", participant.phone],
    ["Email", participant.email],
    ["Alamat", participant.address],
    ["Referal", participant.referral],
  ];

  return (
    <Dialog.Root open onOpenChange={(open) => { if (!open) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50" />
        <Dialog.Content
          className="fixed top-1/2 left-1/2 z-50 max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl border bg-background p-5 text-foreground shadow-xl sm:p-6"
          onCloseAutoFocus={(event) => { event.preventDefault(); restoreFocus(); }}
        >
          <div className="flex items-start gap-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-[var(--success-bg)] text-success">
              <CircleCheck className="size-6" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <Dialog.Title className="text-lg font-semibold">Presensi berhasil</Dialog.Title>
              <Dialog.Description className="text-sm text-muted-foreground">{dateLabel(participant.checkedInAt)}</Dialog.Description>
            </div>
          </div>
          <p className="mt-4 text-xl font-semibold break-words">{participant.name}</p>
          <dl className="mt-3 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 border-t pt-3 text-sm">
            {details.map(([label, value]) => (
              <div key={label} className="contents">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="break-words">{value?.trim() && value !== "-" ? value : "—"}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-5 flex flex-wrap justify-end gap-2">
            <Dialog.Close asChild><Button type="button" variant="outline" size="lg">Tutup</Button></Dialog.Close>
            <Button type="button" size="lg" onClick={onNextScan}><ScanLine /> Scan berikutnya</Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
