import { toast } from "@heroui/react";

/** Small colour dot beside the toast title. */
const mark = (color: string) => <span aria-hidden="true" className={`block size-2.5 rounded-full ${color}`} />;

export const successToast = (msg: string) => {
  toast.success("Success", { description: msg, indicator: mark("bg-green") });
};

export const errorToast = (msg: string) => {
  toast.danger("Error", { description: msg, indicator: mark("bg-danger") });
};
