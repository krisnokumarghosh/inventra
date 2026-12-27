"use client";

import { useState } from "react";
import Image from "next/image";
import { Button } from "@heroui/react";
import { ImageOff, Trash2, Upload } from "lucide-react";
import StatusDialog from "@/components/dashboard/list/StatusDialog";
import { saveLogo } from "@/lib/actions/settings";
import { LOGO_RULE, LOGO_TYPES, MAX_LOGO_BYTES } from "@/lib/settings";
import { compactButtonClass } from "@/lib/styles";
import { errorToast, successToast } from "@/lib/toasts";

const asDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

/** The logo is saved as soon as it is chosen, apart from the rest of the settings. */
export default function LogoField({ logo }: { logo: string | null }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [removing, setRemoving] = useState(false);

  async function upload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // Cleared, so choosing the same file again is noticed.
    event.target.value = "";
    if (!file) return;
    if (!LOGO_TYPES.includes(file.type) || file.size > MAX_LOGO_BYTES) return setError(LOGO_RULE);

    setError("");
    setPending(true);
    try {
      const result = await saveLogo(await asDataUrl(file));
      if (result.success) successToast("Logo saved.");
      else {
        setError(result.message);
        errorToast(result.message);
      }
    } catch {
      setError("Could not upload the file. Try again.");
    }
    setPending(false);
  }

  return (
    <section aria-labelledby="logo-title" className="mt-4 flex max-w-2xl flex-wrap items-center gap-3 rounded-lg border border-line p-4 text-sm">
      <span className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-lg border border-line">
        {logo ? <Image src={logo} alt="Current logo" width={56} height={56} unoptimized className="size-full object-contain" /> : <ImageOff aria-hidden="true" className="size-5 text-muted" />}
      </span>
      <div className="min-w-0 flex-1">
        <h2 id="logo-title" className="font-bold">
          Logo
        </h2>
        <p className="text-muted">Shown in the dashboard menu. {LOGO_RULE}</p>
        <p role="alert" className="text-danger">
          {error}
        </p>
      </div>
      <label className={`${compactButtonClass.outline} inline-flex items-center gap-2 focus-within:outline-2 focus-within:outline-green ${pending ? "opacity-60" : ""}`}>
        <Upload aria-hidden="true" className="size-4" /> {pending ? "Uploading…" : logo ? "Change logo" : "Upload logo"}
        <input type="file" accept={LOGO_TYPES.join(",")} onChange={upload} disabled={pending} className="sr-only" />
      </label>
      {logo && (
        <Button onPress={() => setRemoving(true)} isDisabled={pending} className={compactButtonClass.plain}>
          <Trash2 aria-hidden="true" className="size-4" /> Remove
        </Button>
      )}
      <StatusDialog
        isOpen={removing}
        onClose={() => setRemoving(false)}
        icon={Trash2}
        label="Remove"
        name="the logo"
        text="The menu will show the first letter of your organization's name instead."
        done="Logo removed."
        onConfirm={() => saveLogo("")}
      />
    </section>
  );
}
