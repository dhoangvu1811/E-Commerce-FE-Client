import React from "react";

import type { Metadata } from "next";

import Signin from "@/components/Auth/Signin";

export const metadata: Metadata = {
  title: "Đăng nhập | NextCommerce Nextjs E-commerce template",
  description: "Trang đăng nhập cho NextCommerce Template",

  // other metadata
};

const SigninPage = () => {
  return (
    <main>
      <Signin />
    </main>
  );
};

export default SigninPage;
