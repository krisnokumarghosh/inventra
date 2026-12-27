"use client";

import { useEffect, useRef, useState } from "react";
import { Button, Modal, Spinner } from "@heroui/react";
import Dropdown from "@/components/ui/Dropdown";
import Field, { messageId } from "@/components/ui/Field";
import { loadPaymentOptions, recordPayment } from "@/lib/actions/payment";
import { firstInvalid } from "@/lib/focus";
import { formatMoney } from "@/lib/product";
import { formatDay } from "@/lib/date";
import { PAYMENT_METHODS, centsOf, isPaymentMethod, paymentErrors, type PaymentErrors, type PaymentInput, type PaymentOptions } from "@/lib/payment";
import { compactButtonClass, compactControlClass } from "@/lib/styles";
import { successToast } from "@/lib/toasts";
import { numberTypingError } from "@/lib/validation";

type FormProps = {
  dateFormat: string;
  currency: string;
  /** Today where the organization is. A payment cannot be dated after it. */
  today: string;
  onClose: () => void;
};

export default function PaymentFormModal({ isOpen, ...props }: FormProps & { isOpen: boolean }) {
  return (
    <Modal.Backdrop isOpen={isOpen} onOpenChange={(open) => !open && props.onClose()} isDismissable={false} className="bg-forest/65 backdrop-blur-[2px]">
      <Modal.Container placement="center" scroll="inside">
        <Modal.Dialog className="w-full max-w-xl rounded-2xl! border border-line bg-surface-raised p-0 font-medium text-ink shadow-xl">
          <PaymentForm {...props} />
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}

/** Fetches the suppliers who are owed money each time the form opens, so the balances are current. */
function PaymentForm(props: FormProps) {
  const [options, setOptions] = useState<PaymentOptions | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let closed = false;
    loadPaymentOptions().then(
      (next) => !closed && setOptions(next),
      () => !closed && setFailed(true),
    );
    return () => {
      closed = true;
    };
  }, [attempt]);

  if (options && options.suppliers.length > 0) return <PaymentFields {...props} options={options} />;

  return (
    <div className="p-6">
      <Modal.Heading className="type-large font-bold text-ink">Record a payment</Modal.Heading>
      {options ? (
        <p className="mt-2 text-sm text-muted">Nothing is owed to your suppliers right now. A payment can only be recorded for money that is owed.</p>
      ) : failed ? (
        <p role="alert" className="mt-2 text-sm text-danger">
          Could not load your suppliers. Check your connection and try again.
        </p>
      ) : (
        <div className="grid place-items-center py-8">
          <Spinner color="current" aria-label="Loading suppliers" />
        </div>
      )}
      <div className="mt-5 flex justify-end gap-2">
        <Button onPress={props.onClose} className={compactButtonClass.plain}>
          Close
        </Button>
        {failed && (
          <Button
            onPress={() => {
              setFailed(false);
              setAttempt(attempt + 1);
            }}
            className={compactButtonClass.main}
          >
            Try again
          </Button>
        )}
      </div>
    </div>
  );
}

const NO_ORDER = "none";

function PaymentFields({ currency, today, dateFormat, onClose, options }: FormProps & { options: PaymentOptions }) {
  const [supplierId, setSupplierId] = useState("");
  const [orderChoice, setOrderChoice] = useState(NO_ORDER);
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("");
  const [paidOn, setPaidOn] = useState(today);
  const [reference, setReference] = useState("");
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<PaymentErrors>({});
  const [formError, setFormError] = useState("");
  const [review, setReview] = useState(false);
  const [pending, setPending] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  const supplier = options.suppliers.find(({ id }) => id === supplierId);
  const orders = options.orders.filter((order) => order.supplierId === supplierId);
  const owed = supplier ? (centsOf(supplier.owed) ?? BigInt(0)) : null;
  const input: PaymentInput = { supplierId, purchaseOrderId: orderChoice === NO_ORDER ? "" : orderChoice, amount, method, reference, paidOn, note };

  function chooseSupplier(id: string) {
    setSupplierId(id);
    setOrderChoice(NO_ORDER);
    setErrors({ ...errors, supplierId: undefined, purchaseOrderId: undefined, amount: undefined });
  }

  function changeAmount(value: string) {
    const problem = numberTypingError(value, 12, 2);
    if (!problem) setAmount(value);
    setErrors({ ...errors, amount: problem });
  }

  function showErrors(found: PaymentErrors) {
    setErrors(found);
    // After the next paint, when the messages and aria-invalid are there.
    requestAnimationFrame(() => firstInvalid(formRef.current, "#supplierId")?.focus());
  }

  function handleReview(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    const found = paymentErrors(input, today);
    const paid = centsOf(amount);
    if (supplier && owed !== null && paid !== null && paid > owed) found.amount = `More than the ${formatMoney(supplier.owed, currency)} still owed to ${supplier.name}.`;
    if (Object.keys(found).length > 0) return showErrors(found);

    setErrors({});
    setReview(true);
  }

  async function save() {
    if (pending) return;
    setPending(true);
    setFormError("");
    try {
      const result = await recordPayment(input);
      if (result.success) {
        successToast("The payment was recorded.");
        onClose();
        return;
      }
      // Back to the fields, so the problem can be fixed.
      setReview(false);
      if (result.errors) setErrors(result.errors);
      setFormError(result.message);
    } catch {
      setReview(false);
      setFormError("Could not reach the server. Check your connection and try again.");
    }
    setPending(false);
  }

  if (review) {
    const methodLabel = isPaymentMethod(method) ? PAYMENT_METHODS[method] : "";
    const orderCode = orders.find(({ id }) => id === orderChoice)?.code;
    return (
      <div className="p-6">
        <Modal.Heading className="type-large font-bold text-ink">Check the payment</Modal.Heading>
        <dl className="mt-4 divide-y divide-line border-y border-line text-sm">
          {[
            ["Supplier", supplier?.name ?? ""],
            ["Amount", formatMoney(amount, currency)],
            ["Paid on", formatDay(paidOn, dateFormat)],
            ["Method", methodLabel],
            ["Order", orderCode ?? "No specific order"],
            ["Reference", reference || "None"],
          ].map(([label, value]) => (
            <div key={label} className="flex justify-between gap-4 py-2">
              <dt className="text-muted">{label}</dt>
              <dd className="text-right font-bold wrap-anywhere tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-sm text-muted">
          This only records a payment you have already made. Inventra does not send any money. You can void it later, but it cannot be deleted.
        </p>
        {formError && (
          <p role="alert" className="mt-3 rounded-lg bg-danger-100 px-3 py-2 text-sm text-danger">
            {formError}
          </p>
        )}
        <div className="mt-5 flex justify-end gap-2">
          <Button isDisabled={pending} onPress={() => setReview(false)} className={compactButtonClass.plain}>
            Back
          </Button>
          <Button isPending={pending} onPress={save} className={compactButtonClass.main}>
            {pending ? "Saving…" : "Record payment"}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form ref={formRef} noValidate onSubmit={handleReview} className="flex min-h-0 flex-1 flex-col">
      <div className="px-6 pt-5 pb-1 max-md:px-4">
        <Modal.Heading className="type-large font-bold text-ink">Record a payment</Modal.Heading>
        <p className="mt-1 text-sm text-muted">Record money you have already paid outside Inventra. Nothing is sent from here.</p>
      </div>

      <div className="min-h-0 flex-1 scrollbar-thin space-y-4 overflow-y-auto px-6 py-4 max-md:px-4">
        <div className="grid grid-cols-2 gap-3 max-sm:grid-cols-1">
          <Field compact name="supplierId" label="Supplier" error={errors.supplierId}>
            <Dropdown
              compact
              name="supplierId"
              label="Supplier"
              value={supplierId}
              placeholder="Choose a supplier"
              searchPlaceholder="Search suppliers"
              options={options.suppliers.map(({ id, name, owed: amountOwed }) => ({ value: id, label: name, note: `${formatMoney(amountOwed, currency)} owed` }))}
              onChange={chooseSupplier}
              invalid={Boolean(errors.supplierId)}
            />
          </Field>
          <Field compact name="purchaseOrderId" label="Order (optional)" error={errors.purchaseOrderId}>
            <Dropdown
              compact
              name="purchaseOrderId"
              label="Order (optional)"
              value={orderChoice}
              options={[{ value: NO_ORDER, label: "No specific order" }, ...orders.map(({ id, code }) => ({ value: id, label: code }))]}
              onChange={setOrderChoice}
              invalid={Boolean(errors.purchaseOrderId)}
            />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-3 max-sm:grid-cols-1">
          <Field
            compact
            name="amount"
            label={`Amount (${currency})`}
            hint={supplier ? `Still owed to ${supplier.name}: ${formatMoney(supplier.owed, currency)}` : undefined}
            error={errors.amount}
          >
            <input
              id="amount"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              placeholder="0.00"
              value={amount}
              onChange={(event) => changeAmount(event.target.value)}
              aria-invalid={Boolean(errors.amount)}
              aria-describedby={messageId("amount")}
              className={`${compactControlClass} tabular-nums`}
            />
          </Field>
          <Field compact name="method" label="Paid by" error={errors.method}>
            <Dropdown
              compact
              name="method"
              label="Paid by"
              value={method}
              placeholder="Choose a method"
              options={Object.entries(PAYMENT_METHODS).map(([value, label]) => ({ value, label }))}
              onChange={(value) => {
                setMethod(value);
                setErrors({ ...errors, method: undefined });
              }}
              invalid={Boolean(errors.method)}
            />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-3 max-sm:grid-cols-1">
          <Field compact name="paidOn" label="Date paid" error={errors.paidOn}>
            <input
              id="paidOn"
              type="date"
              max={today}
              value={paidOn}
              onChange={(event) => {
                setPaidOn(event.target.value);
                setErrors({ ...errors, paidOn: undefined });
              }}
              aria-invalid={Boolean(errors.paidOn)}
              aria-describedby={messageId("paidOn")}
              className={compactControlClass}
            />
          </Field>
          <Field compact name="reference" label="Reference (optional)" error={errors.reference}>
            <input
              id="reference"
              type="text"
              maxLength={80}
              value={reference}
              onChange={(event) => setReference(event.target.value)}
              aria-invalid={Boolean(errors.reference)}
              aria-describedby={messageId("reference")}
              placeholder="Cheque or transfer number"
              className={compactControlClass}
            />
          </Field>
        </div>

        <Field compact name="note" label="Note (optional)" error={errors.note}>
          <textarea
            id="note"
            rows={2}
            maxLength={500}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            aria-invalid={Boolean(errors.note)}
            aria-describedby={messageId("note")}
            className={`${compactControlClass} h-auto py-2`}
          />
        </Field>
      </div>

      <div className="border-t border-line px-6 py-4 max-md:px-4">
        {formError && (
          <p role="alert" className="mb-3 rounded-lg bg-danger-100 px-3 py-2 text-sm text-danger">
            {formError}
          </p>
        )}
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button type="button" onPress={onClose} className={compactButtonClass.plain}>
            Cancel
          </Button>
          <Button type="submit" className={compactButtonClass.main}>
            Review payment
          </Button>
        </div>
      </div>
    </form>
  );
}
