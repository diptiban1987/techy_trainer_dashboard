"use client";

import React from "react";
import { Toaster as SonnerToaster } from "sonner";

type ToasterProps = React.ComponentProps<typeof SonnerToaster>;

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <SonnerToaster
      position="top-right"
      toastOptions={{
        duration: 3000,
      }}
      {...props}
    />
  );
};

export { Toaster };
