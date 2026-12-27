"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@heroui/react";
import { Ellipsis, Store, Truck, Warehouse } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useRouter } from "next/navigation";
import SubmitButton from "@/components/authentication/SubmitButton";
import BrandColorField from "@/components/onboarding/BrandColorField";
import Dropdown, { type DropdownOption } from "@/components/ui/Dropdown";
import Field, { messageId } from "@/components/ui/Field";
import StepProgress from "@/components/onboarding/StepProgress";
import { createOrganization } from "@/lib/actions/organization";
import { firstInvalid } from "@/lib/focus";
import {
  BRAND_COLORS,
  BUSINESS_TYPES,
  CURRENCIES,
  organizationErrors,
  type OrganizationErrors,
  type OrganizationInput,
} from "@/lib/organization";
import { EASE_LD, controlClass } from "@/lib/styles";
import { errorToast, successToast } from "@/lib/toasts";

type FieldName = keyof OrganizationInput;

/** Fields are listed top to bottom, so the first problem in a step gets the focus. */
const STEPS: { label: string; title: string; description: string; fields: FieldName[] }[] = [
  {
    label: "Business",
    title: "Tell us about your business",
    description: "Your team will see this name when they log in.",
    fields: ["name", "businessType"],
  },
  {
    label: "Details",
    title: "Check your details",
    description: "We filled these in for you. Change anything that isn’t right.",
    fields: ["email", "currency", "timezone"],
  },
  {
    label: "Brand",
    title: "Pick your brand color",
    description: "This is the last step.",
    fields: ["brandColor"],
  },
];

const TYPE_ICONS = { RETAILER: Store, DISTRIBUTOR: Truck, WHOLESALER: Warehouse, OTHER: Ellipsis };

type CreateOrganizationFormProps = {
  defaultEmail: string;
  timezones: DropdownOption[];
};

export default function CreateOrganizationForm({ defaultEmail, timezones }: CreateOrganizationFormProps) {
  const [step, setStep] = useState(0);
  const [values, setValues] = useState<OrganizationInput>({
    name: "",
    businessType: "",
    email: defaultEmail,
    currency: "BDT",
    timezone: "Asia/Dhaka",
    brandColor: BRAND_COLORS[0].value,
  });
  const [errors, setErrors] = useState<OrganizationErrors>({});
  const [formError, setFormError] = useState("");
  const [pending, setPending] = useState(false);
  const router = useRouter();
  const reduce = useReducedMotion();
  const formRef = useRef<HTMLFormElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const shownStep = useRef(0);

  const current = STEPS[step];
  const isLast = step === STEPS.length - 1;

  // After a step change, moves the focus to the field that needs fixing, or to the new heading.
  useEffect(() => {
    if (shownStep.current === step) return;
    shownStep.current = step;
    window.scrollTo(0, 0);
    (firstInvalid(formRef.current) ?? headingRef.current)?.focus();
  }, [step]);

  function change(field: FieldName, value: string) {
    setValues((previous) => ({ ...previous, [field]: value }));
    setErrors((previous) => ({ ...previous, [field]: undefined }));
    setFormError("");
  }

  function fail(message: string) {
    setFormError(message);
    errorToast(message);
  }

  /** Shows the errors and opens the first step that has one. */
  function showErrors(found: OrganizationErrors) {
    setErrors(found);
    const target = STEPS.findIndex(({ fields }) => fields.some((field) => found[field]));
    if (target !== step) return setStep(target);
    const first = current.fields.find((field) => found[field]);
    formRef.current?.querySelector<HTMLElement>(`[name="${first}"], #${first}`)?.focus();
  }

  async function handleSubmit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setFormError("");

    const all = organizationErrors(values);
    const found: OrganizationErrors = {};
    for (const field of current.fields) if (all[field]) found[field] = all[field];
    if (Object.keys(found).length > 0) return showErrors(found);
    if (!isLast) return setStep(step + 1);

    setPending(true);
    try {
      const result = await createOrganization(values);
      if (result.success) {
        successToast(`${values.name.trim()} is ready.`);
        router.push("/dashboard");
        return; // stay pending until the next page replaces the form
      }
      if (result.errors) showErrors(result.errors);
      else fail(result.message);
    } catch {
      fail("Could not reach the server. Check your connection and try again.");
    }
    setPending(false);
  }

  /** Attributes every text input shares. */
  const control = (field: FieldName) => ({
    id: field,
    name: field,
    value: values[field],
    onChange: (event: React.ChangeEvent<HTMLInputElement>) => change(field, event.target.value),
    "aria-invalid": Boolean(errors[field]),
    "aria-describedby": messageId(field),
  });

  return (
    <div className="mx-auto w-full max-w-160 px-4 py-10 max-md:py-6">
      <StepProgress steps={STEPS.map(({ label }) => label)} current={step} />

      <form ref={formRef} noValidate onSubmit={handleSubmit} className="mt-12 max-md:mt-8">
        <AnimatePresence initial={false}>
          <motion.div
            key={step}
            initial={reduce ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: EASE_LD }}
          >
            <h1 ref={headingRef} tabIndex={-1} className="type-h2 outline-none focus-visible:outline-none">
              {current.title}
            </h1>
            <p className="mt-3">{current.description}</p>

            <div className="mt-10 space-y-8">
              {step === 0 && (
                <>
                  <Field name="name" label="Organization name" error={errors.name}>
                    <input {...control("name")} type="text" autoComplete="organization" maxLength={100} placeholder="e.g. Rahman Traders" className={controlClass} />
                  </Field>

                  <fieldset aria-describedby={messageId("businessType")}>
                    <legend className="font-bold">What kind of business is it?</legend>
                    <div className="mt-2 grid grid-cols-2 gap-3">
                      {BUSINESS_TYPES.map((type) => {
                        const Icon = TYPE_ICONS[type.value];
                        return (
                          <label
                            key={type.value}
                            className={`relative flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition-colors duration-300 max-md:flex-col hover:border-green has-checked:border-yellow has-checked:bg-yellow has-checked:text-on-accent has-focus-visible:outline-2 has-focus-visible:outline-offset-3 has-focus-visible:outline-ink ${
                              errors.businessType ? "border-danger" : "border-line"
                            }`}
                          >
                            <input
                              type="radio"
                              name="businessType"
                              value={type.value}
                              checked={values.businessType === type.value}
                              onChange={() => change("businessType", type.value)}
                              className="absolute inset-0 cursor-pointer opacity-0"
                            />
                            <Icon aria-hidden="true" className="mt-0.5 size-6 shrink-0" />
                            <span>
                              <span className="block font-bold">{type.label}</span>
                              <span className="block text-base">{type.hint}</span>
                            </span>
                          </label>
                        );
                      })}
                    </div>
                    <p id={messageId("businessType")} className="text-base text-danger not-empty:mt-2">
                      {errors.businessType}
                    </p>
                  </fieldset>
                </>
              )}

              {step === 1 && (
                <>
                  <Field name="email" label="Business email" hint="This is your own email. Use your business email if you have one." error={errors.email}>
                    <input {...control("email")} type="email" autoComplete="email" maxLength={254} className={controlClass} />
                  </Field>

                  <div className="grid gap-x-3 gap-y-8 md:grid-cols-2">
                    <Field name="currency" label="Currency" hint="For your prices and reports." error={errors.currency}>
                      <Dropdown name="currency" label="Currency" value={values.currency} options={CURRENCIES} onChange={(value) => change("currency", value)} invalid={Boolean(errors.currency)} />
                    </Field>
                    <Field name="timezone" label="Time zone" hint="For dates and daily reports." error={errors.timezone}>
                      <Dropdown name="timezone" label="Time zone" value={values.timezone} options={timezones} onChange={(value) => change("timezone", value)} invalid={Boolean(errors.timezone)} searchPlaceholder="Search city or GMT" />
                    </Field>
                  </div>
                </>
              )}

              {step === 2 && (
                <BrandColorField value={values.brandColor} organizationName={values.name} onChange={(color) => change("brandColor", color)} error={errors.brandColor} />
              )}
            </div>
          </motion.div>
        </AnimatePresence>

        {formError && (
          <p role="alert" className="mt-8 rounded-xl bg-danger-100 px-4 py-3 text-base text-danger">
            {formError}
          </p>
        )}

        <div className="mt-10 grid gap-3 md:grid-cols-[auto_1fr]">
          <SubmitButton pending={pending} label={isLast ? "Create organization" : "Continue"} pendingLabel="Creating…" />
          <Button
            type="button"
            variant="ghost"
            isDisabled={pending}
            onPress={() => (step === 0 ? router.push("/onboarding") : setStep(step - 1))}
            className="h-13 w-full cursor-pointer shape-pill border border-ink bg-transparent px-7 text-lg font-bold text-ink transition-colors duration-300 hover:bg-green-50 data-[hovered=true]:bg-green-50 md:order-first"
          >
            Back
          </Button>
        </div>
      </form>
    </div>
  );
}
