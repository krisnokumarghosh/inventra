import { AlertDialog, Button } from "@heroui/react";
import { LogOut } from "lucide-react";

const BUTTON = "h-11 min-w-0 flex-1 cursor-pointer shape-pill px-5 text-base font-bold transition-colors duration-300";

/** Asks before logging out. It stays open, and cannot be closed, while the log out is running. */
export default function LogoutConfirmModal({
  isOpen,
  pending,
  onOpenChange,
  onConfirm,
}: {
  isOpen: boolean;
  pending: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}) {
  return (
    <AlertDialog.Backdrop isOpen={isOpen} onOpenChange={onOpenChange} isDismissable={!pending} isKeyboardDismissDisabled={pending} className="bg-forest/65 backdrop-blur-[2px]">
      <AlertDialog.Container placement="center">
        <AlertDialog.Dialog className="w-full max-w-sm rounded-2xl! border border-line bg-surface-raised p-6 text-center font-medium text-ink shadow-xl">
          <span aria-hidden="true" className="mx-auto grid size-12 place-items-center rounded-xl bg-yellow text-on-accent">
            <LogOut className="size-5" />
          </span>
          <AlertDialog.Heading className="type-large mt-4 font-bold text-ink">Log out of Inventra?</AlertDialog.Heading>
          <p className="mt-2 text-base text-balance text-muted">You will need your email and password to log in again.</p>
          <div className="mt-6 flex gap-2.5 max-sm:flex-col-reverse">
            <Button isDisabled={pending} onPress={() => onOpenChange(false)} className={`${BUTTON} bg-mist text-ink hover:bg-line data-[hovered=true]:bg-line max-sm:w-full max-sm:flex-none`}>
              Stay logged in
            </Button>
            <Button isPending={pending} onPress={onConfirm} className={`${BUTTON} bg-green text-white hover:bg-green-400 data-[hovered=true]:bg-green-400 max-sm:w-full max-sm:flex-none`}>
              {pending ? "Logging out…" : "Log out"}
            </Button>
          </div>
        </AlertDialog.Dialog>
      </AlertDialog.Container>
    </AlertDialog.Backdrop>
  );
}
