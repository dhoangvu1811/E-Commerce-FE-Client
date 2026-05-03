import React from "react";

import type { Metadata } from "next";

import Signup from "@/components/Auth/Signup";

export const metadata: Metadata = {
  title: "Đăng ký | NextCommerce Nextjs E-commerce template",
  description: "Trang đăng ký cho NextCommerce Template",

  // other metadata
};

const SignupPage = () => {
  return (
    <main>
      <Signup />
    </main>
  );
};

export default SignupPage;
