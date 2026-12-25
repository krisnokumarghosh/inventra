"use client";

import { Toast } from "@heroui/react";

export default function InventraToasts() {
  return <Toast.Provider className="inventra-toasts" placement="top end" maxVisibleToasts={3} width="22rem" aria-label="Notifications" />;
}
