"use client";

import React, { useEffect } from "react";

import { useRouter } from "next/navigation";

import { Provider } from "react-redux";

import { store } from "./store";
import { setLogoutCallback } from "@/apis/axiosInstance";

function AxiosSetup() {
  const router = useRouter();

  useEffect(() => {
    // Use Next.js router navigation to avoid full page reload on auth timeout.
    setLogoutCallback(() => {
      router.push('/signin');
    });
  }, [router]);

  return null;
}

export function ReduxProvider({ children }: { children: React.ReactNode }) {
  return (
    <Provider store={store}>
      <AxiosSetup />
      {children}
    </Provider>
  );
}
