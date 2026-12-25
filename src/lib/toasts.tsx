import { toast } from "@heroui/react";

/** Small colour square in the toast's header row. */
const mark = (color: string) => <span aria-hidden="true" className={`block size-2.5 ${color}`} />;

export const successToast = (msg: string) => {
  toast.success("Success", { description: msg, indicator: mark("bg-teal") });
};

export const errorToast = (msg: string) => {
  toast.danger("Error", { description: msg, indicator: mark("bg-crimson") });
};
