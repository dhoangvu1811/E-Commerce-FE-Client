import React, { Suspense } from "react";

import type { Metadata } from "next";

import MyAccount from "@/components/MyAccount";

export const metadata: Metadata = {
  title: "My Account | NextCommerce Nextjs E-commerce template",
  description: "This is My Account page for NextCommerce Template",

  // other metadata
};

const MyAccountPage = () => {
  return (
    <main>
      <Suspense fallback={<div className='py-20 text-center'>Loading...</div>}>
        <MyAccount />
      </Suspense>
    </main>
  );
};

export default MyAccountPage;
