"use client";

import { useRef, useState } from "react";
import { Button } from "@heroui/react";
import { Settings } from "lucide-react";
import StatusDialog from "@/components/dashboard/list/StatusDialog";
import BrandColorField from "@/components/onboarding/BrandColorField";
import Dropdown, { type DropdownOption } from "@/components/ui/Dropdown";
import Field, { messageId } from "@/components/ui/Field";
import { saveSettings } from "@/lib/actions/settings";
import { firstInvalid } from "@/lib/focus";
import { DATE_FORMATS } from "@/lib/date";
import { BUSINESS_TYPES, CURRENCIES } from "@/lib/organization";
import { PRODUCT_UNITS } from "@/lib/product";
import { CURRENCY_LOCK_REASON, changedFields, settingsErrors, type SettingsDetails, type SettingsErrors, type SettingsInput, type SettingsResult } from "@/lib/settings";
import { compactButtonClass, compactControlClass } from "@/lib/styles";
import { errorToast, successToast } from "@/lib/toasts";

const UNREACHABLE = "Could not reach the server. Check your connection and try again.";
const BUSINESS_OPTIONS = BUSINESS_TYPES.map(({ value, label }) => ({ value, label }));
/** "none" stands for no default unit in the dropdown. */
const UNIT_OPTIONS = [{ value: "none", label: "No default" }, ...PRODUCT_UNITS.map(({ value, label, note }) => ({ value, label, note }))];

type SettingsFormProps = {
  initial: SettingsDetails;
  timezones: DropdownOption[];
};

/** Says in words what a change of currency, time zone or approval means, before it is saved. */
function confirmText(before: SettingsInput, after: SettingsInput) {
  const parts: string[] = [];
  if (before.currency !== after.currency) parts.push(`Currency changes from ${before.currency} to ${after.currency}.`);
  if (before.timezone !== after.timezone) {
    parts.push(`Time zone changes from ${before.timezone.replaceAll("_", " ")} to ${after.timezone.replaceAll("_", " ")}.`);
  }
  if (parts.length > 0) parts.push("Prices, dates and reports will use these from now on.");
  if (before.adjustmentApproval && !after.adjustmentApproval) parts.push("Stock corrections will no longer wait for an owner or admin to approve them.");
  return parts.join(" ");
}

export default function SettingsForm({ initial, timezones }: SettingsFormProps) {
  const { currencyLocked: locked, ...saved } = initial;
  const [baseline, setBaseline] = useState<SettingsInput>(saved);
  const [values, setValues] = useState<SettingsInput>(saved);
  const [errors, setErrors] = useState<SettingsErrors>({});
  const [formError, setFormError] = useState("");
  const [pending, setPending] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  const changed = changedFields(baseline, values);
  const dirty = changed.length > 0;
  const currencyName = CURRENCIES.find((currency) => currency.value === values.currency)?.label ?? values.currency;
  const needsConfirm = changed.includes("currency") || changed.includes("timezone") || (changed.includes("adjustmentApproval") && !values.adjustmentApproval);

  function change(field: keyof SettingsInput, value: string | boolean) {
    setValues((previous) => ({ ...previous, [field]: value }));
    setErrors((previous) => ({ ...previous, [field]: undefined }));
    setFormError("");
  }

  function discard() {
    setValues(baseline);
    setErrors({});
    setFormError("");
  }

  /** Sends the change. The page is refreshed by the server action, so the sidebar shows the new name and colour. */
  async function save(): Promise<SettingsResult> {
    setPending(true);
    try {
      const result = await saveSettings(values);
      if (result.success) {
        setBaseline(values);
        setErrors({});
        setFormError("");
      } else {
        setErrors(result.errors ?? {});
        setFormError(result.message);
      }
      return result;
    } catch {
      setFormError(UNREACHABLE);
      return { success: false, message: UNREACHABLE };
    } finally {
      setPending(false);
    }
  }

  /** The dialog closes on success by itself. Closing it on failure too lets the form show the problem. */
  async function confirmSave() {
    const result = await save();
    if (!result.success) setConfirming(false);
    return result;
  }

  async function handleSubmit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || !dirty) return;
    setFormError("");

    const found = settingsErrors(values);
    if (Object.keys(found).length > 0) {
      setErrors(found);
      // After the next paint, when the messages and aria-invalid are there.
      requestAnimationFrame(() => firstInvalid(formRef.current)?.focus());
      return;
    }
    if (needsConfirm) return setConfirming(true);

    const result = await save();
    if (result.success) successToast("Settings saved.");
    else errorToast(result.message);
  }

  /** Attributes every text input shares. */
  const control = (field: Exclude<keyof SettingsInput, "adjustmentApproval">) => ({
    id: field,
    name: field,
    value: values[field],
    onChange: (event: React.ChangeEvent<HTMLInputElement>) => change(field, event.target.value),
    "aria-invalid": Boolean(errors[field]),
    "aria-describedby": messageId(field),
  });

  return (
    <form ref={formRef} noValidate onSubmit={handleSubmit} className="mt-6 max-w-3xl">
      <div className="grid gap-x-4 gap-y-6 md:grid-cols-2">
        <Field compact name="name" label="Organization name" error={errors.name}>
          <input {...control("name")} type="text" autoComplete="organization" maxLength={100} className={compactControlClass} />
        </Field>

        <Field compact name="email" label="Business email" hint="Used to identify the organization." error={errors.email}>
          <input {...control("email")} type="email" autoComplete="email" maxLength={254} className={compactControlClass} />
        </Field>

        <Field compact name="businessType" label="Business type" error={errors.businessType}>
          <Dropdown
            compact
            name="businessType"
            label="Business type"
            value={values.businessType}
            options={BUSINESS_OPTIONS}
            onChange={(value) => change("businessType", value)}
            invalid={Boolean(errors.businessType)}
          />
        </Field>

        <Field compact name="currency" label="Currency" hint={locked ? undefined : "For your prices and reports."} error={errors.currency}>
          {locked ? (
            <>
              <input
                id="currency"
                name="currency"
                type="text"
                value={`${currencyName} (${values.currency})`}
                disabled
                readOnly
                aria-describedby="currency-lock"
                className={`${compactControlClass} cursor-not-allowed opacity-60`}
              />
              <p id="currency-lock" className="mt-2 text-sm text-muted">
                {CURRENCY_LOCK_REASON}
              </p>
            </>
          ) : (
            <Dropdown
              compact
              name="currency"
              label="Currency"
              value={values.currency}
              options={CURRENCIES}
              onChange={(value) => change("currency", value)}
              invalid={Boolean(errors.currency)}
            />
          )}
        </Field>

        <Field compact name="timezone" label="Time zone" hint="For dates and daily reports." error={errors.timezone}>
          <Dropdown
            compact
            name="timezone"
            label="Time zone"
            value={values.timezone}
            options={timezones}
            onChange={(value) => change("timezone", value)}
            invalid={Boolean(errors.timezone)}
            searchPlaceholder="Search city or GMT"
          />
        </Field>

        <Field compact name="dateFormat" label="Date format" error={errors.dateFormat}>
          <Dropdown compact name="dateFormat" label="Date format" value={values.dateFormat} options={DATE_FORMATS} onChange={(value) => change("dateFormat", value)} invalid={Boolean(errors.dateFormat)} />
        </Field>

        <Field compact name="defaultUnit" label="Default unit" hint="Suggested for new products." error={errors.defaultUnit}>
          <Dropdown
            compact
            name="defaultUnit"
            label="Default unit"
            value={values.defaultUnit || "none"}
            options={UNIT_OPTIONS}
            onChange={(value) => change("defaultUnit", value === "none" ? "" : value)}
            invalid={Boolean(errors.defaultUnit)}
          />
        </Field>

        <Field compact name="taxRate" label="Tax rate (%)" hint="Added on top of order totals, not part of product cost or COGS. A change also applies to existing orders." error={errors.taxRate}>
          <input {...control("taxRate")} type="text" inputMode="decimal" maxLength={6} className={compactControlClass} />
        </Field>

        <Field compact name="holdingRate" label="Yearly holding cost (%)" hint="What keeping stock costs a year, as a share of its value." error={errors.holdingRate}>
          <input {...control("holdingRate")} type="text" inputMode="decimal" maxLength={6} className={compactControlClass} />
        </Field>

        <label className="flex cursor-pointer items-start gap-3 text-sm md:col-span-2">
          <input type="checkbox" role="switch" checked={values.adjustmentApproval} onChange={(event) => change("adjustmentApproval", event.target.checked)} className="mt-0.5 size-4 shrink-0 accent-green" />
          <span>
            <span className="block font-bold">Approve stock adjustments</span>
            <span className="text-muted">Stock corrections wait for an owner or admin before they change the stock.</span>
          </span>
        </label>

        <div className="md:col-span-2">
          <BrandColorField value={values.brandColor} organizationName={values.name} onChange={(color) => change("brandColor", color)} error={errors.brandColor} />
        </div>
      </div>

      {formError && (
        <p role="alert" className="mt-6 rounded-xl bg-danger-100 px-4 py-3 text-sm text-danger">
          {formError}
        </p>
      )}

      <div className="mt-8 flex flex-wrap items-center gap-2">
        <Button type="submit" isDisabled={!dirty || pending} isPending={pending} className={compactButtonClass.main}>
          {pending ? "Saving…" : "Save changes"}
        </Button>
        {dirty && !pending && (
          <Button type="button" onPress={discard} className={compactButtonClass.plain}>
            Discard changes
          </Button>
        )}
      </div>

      <StatusDialog
        isOpen={confirming}
        onClose={() => setConfirming(false)}
        icon={Settings}
        label="Save"
        name="changes"
        text={confirmText(baseline, values)}
        done="Settings saved."
        onConfirm={confirmSave}
      />
    </form>
  );
}
